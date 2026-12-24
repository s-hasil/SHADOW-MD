const {DatabaseSync} = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const dir = process.env.SHADOW_HOME || path.join(__dirname,'..','data');
const memory = process.env.SHADOW_DB === ':memory:';
if (!memory) fs.mkdirSync(dir,{recursive:true,mode:0o700});
const db = new DatabaseSync(memory ? ':memory:' : path.join(dir,'shadow.sqlite'));
db.exec(`PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS records (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, id TEXT, body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lookup ON records(kind,id);
CREATE UNIQUE INDEX IF NOT EXISTS single_record ON records(kind,id) WHERE kind != 'warn';`);

function atomic(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const value = fn();
        db.exec('COMMIT');
        return value;
    } catch(e) { db.exec('ROLLBACK'); throw e; }
}
function read(kind,id) {
    const row=db.prepare('SELECT body FROM records WHERE kind=? AND id=?').get(kind,String(id));
    return row ? JSON.parse(row.body) : null;
}
function put(kind,id,value) {
    db.prepare('INSERT INTO records(kind,id,body) VALUES(?,?,?) ON CONFLICT DO UPDATE SET body=excluded.body')
        .run(kind,String(id),JSON.stringify(value));
}
function list(kind) {
    return db.prepare('SELECT body FROM records WHERE kind=? ORDER BY seq').all(kind).map(r=>JSON.parse(r.body));
}
function model(kind,defaults={}) {
    function rows(filter={}) {
        const matches = filter.id == null ?
            db.prepare('SELECT seq,body FROM records WHERE kind=? ORDER BY seq').all(kind) :
            db.prepare('SELECT seq,body FROM records WHERE kind=? AND id=? ORDER BY seq').all(kind,String(filter.id));
        return matches.map(r=>({seq:r.seq,data:JSON.parse(r.body)}))
            .filter(r=>Object.entries(filter).every(([k,v])=>String(r.data[k])===String(v)));
    }
    return class Record {
        constructor(fields){ Object.assign(this,defaults,fields); }
        async save(){
            if(kind==='notes' && this.id==null) {
                atomic(()=>{
                    const row=db.prepare('SELECT COALESCE(MAX(CAST(id AS INTEGER)),0)+1 AS n FROM records WHERE kind=?').get(kind);
                    this.id=String(row.n);
                    put(kind,this.id,this);
                });
            } else {
                db.prepare('INSERT INTO records(kind,id,body) VALUES(?,?,?)')
                    .run(kind,this.id==null ? null : String(this.id),JSON.stringify(this));
            }
            return this;
        }
        static async findOne(filter){ return rows(filter)[0]?.data || null; }
        static find(filter){
            const results=rows(filter).map(r=>r.data);
            Object.defineProperty(results,'where',{value:key=>({in:values=>results.filter(r=>values.includes(r[key]))})});
            return results;
        }
        static async updateOne(filter,patch){
            return atomic(()=>{
                const row=rows(filter)[0];
                if(!row) return {matchedCount:0};
                const next={...row.data,...(patch.$set || patch)};
                db.prepare('UPDATE records SET body=?,id=? WHERE seq=?').run(JSON.stringify(next),String(next.id),row.seq);
                return {matchedCount:1};
            });
        }
        static async findOneAndDelete(filter){
            return atomic(()=>{
                const row=rows(filter)[0];
                if(!row) return null;
                db.prepare('DELETE FROM records WHERE seq=?').run(row.seq);
                return row.data;
            });
        }
        static async deleteOne(filter){return {deletedCount:Number(!!await this.findOneAndDelete(filter))};}
        static async countDocuments(filter){return rows(filter).length;}
        static collection={drop:()=>db.prepare('DELETE FROM records WHERE kind=?').run(kind)};
    };
}
const xpFor=level=>100*level*level;
const Levels={
    xpFor,
    fetch(userID){ return read('xp',userID) || {userID,level:0,xp:0}; },
    appendXp(id,server,amount){
        return atomic(()=>{
            const user=this.fetch(id), before=user.level;
            user.xp+=amount;
            user.level=Math.floor(Math.sqrt(user.xp/100));
            put('xp',id,user);
            return user.level>before;
        });
    },
    fetchLeaderboard(server,n){return list('xp').sort((a,b)=>b.xp-a.xp).slice(0,n);}
};
module.exports={model,read,put,list,atomic,Levels};
