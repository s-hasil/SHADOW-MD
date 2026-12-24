// Shadow MD • JoyBoySer
const { randomInt } = require('node:crypto');
const { cmd } = require('../lib/commands');
const rounds = new Map();
const moves = ['rock','paper','scissors'];
const words = ['rocket','galaxy','planet','shadow','dragon','pirate','castle','meteor','puzzle','forest'];
const usage = {
    rps:'rock | paper | scissors', dice:'[sides, 2–100]', coin:'heads | tails',
    guess:'[1–50]', quickmath:'[answer]', scramble:'[word]', endgame:''
};

function start(key, game, answer, prompt) {
    if (rounds.size >= 2000) rounds.delete(rounds.keys().next().value);
    rounds.set(key, { game, answer:String(answer), prompt, left:game === 'guess' ? 6 : 3, until:Date.now()+300000 });
    return prompt;
}
function play(game, input, key, prefix) {
    if (game === 'games') return '🎮 Shadow Arcade\n' + Object.entries(usage)
        .map(([name,args]) => prefix+name+' '+args).join('\n') +
        '\n'+prefix+'ttt — two players in a group\nOne puzzle per player per chat. Five minutes per round.';
    if (game === 'rps') {
        const player = moves.indexOf(input);
        if (player < 0) return prefix+'rps '+usage.rps;
        const bot = randomInt(3);
        return 'I chose '+moves[bot]+'. '+['Draw!','You win!','I win!'][(player-bot+3)%3];
    }
    if (game === 'dice') {
        const sides = input || '6';
        if (!/^([2-9]|[1-9]\d|100)$/.test(sides)) return 'Choose 2–100 sides.';
        return '🎲 '+randomInt(1,Number(sides)+1)+' / '+sides;
    }
    if (game === 'coin') {
        if (input && !['heads','tails'].includes(input)) return prefix+'coin heads | tails';
        const face = randomInt(2) ? 'heads' : 'tails';
        return face + (input ? (face === input ? ' — you win!' : ' — try again!') : '');
    }
    let round = rounds.get(key);
    if (round && Date.now() >= round.until) {
        rounds.delete(key);
        round = null;
    }
    if (game === 'endgame') return rounds.delete(key) ? 'Round ended.' : 'No active round.';
    if (round && round.game !== game) return 'Finish '+prefix+round.game+' or use '+prefix+'endgame.';
    if (!round) {
        if (input) return 'Start a round with '+prefix+game;
        if (game === 'guess') return start(key,game,randomInt(1,51),'Guess 1–50 in six tries. Reply '+prefix+'guess 25');
        if (game === 'quickmath') {
            const a=randomInt(2,16), b=randomInt(2,16);
            return start(key,game,a*b,a+' × '+b+' = ? Reply '+prefix+'quickmath <answer>');
        }
        const word=words[randomInt(words.length)], letters=[...word];
        for (let i=letters.length-1;i>0;i--) {
            const j=randomInt(i+1);
            [letters[i],letters[j]]=[letters[j],letters[i]];
        }
        const clue = letters.join('') === word ? word.slice(1)+word[0] : letters.join('');
        return start(key,game,word,'Unscramble '+clue+'. Reply '+prefix+'scramble <word>');
    }
    if (!input) return round.prompt+' ('+round.left+' tries left)';
    if (game !== 'scramble' && (!/^[1-9]\d{0,2}$/.test(input) || (game==='guess' && +input>50))) return round.prompt;
    if (input === round.answer) {
        rounds.delete(key);
        return '🏆 Correct! '+round.answer;
    }
    if (--round.left === 0) {
        rounds.delete(key);
        return 'Game over. Answer: '+round.answer;
    }
    const hint = game === 'guess' ? (+input < +round.answer ? 'Higher' : 'Lower') : 'Try again';
    return hint+' — '+round.left+' tries left.';
}

for (const pattern of ['games',...Object.keys(usage)]) {
    cmd({pattern, category:'game', desc:'Shadow Arcade', use:usage[pattern]}, (client,m,text,{prefix}) =>
        m.reply(play(pattern,text.toLowerCase(),m.chat+':'+m.sender,prefix)));
}
