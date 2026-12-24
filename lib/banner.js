// Static artwork rendered once per process.
let cached;
module.exports=function banner(){
    if(cached)return cached;
    const stars=Array.from({length:95},(_,i)=>'<circle cx="'+(i*367%980)+'" cy="'+(i*i*37%320)+'" r="'+(i%3/2+.5)+'"/>').join('');
    const svg=`<svg width="1000" height="330" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sky" x2="1" y2="0.4"><stop stop-color="#081024"/><stop offset="1" stop-color="#311764"/></linearGradient>
    <linearGradient id="orb" x2="0.55" y2="1"><stop stop-color="#8afcff"/><stop offset=".3" stop-color="#8362ff"/><stop offset="1" stop-color="#180e37"/></linearGradient></defs>
    <rect width="1000" height="330" fill="url(#sky)"/><g fill="#dbdaff" opacity=".6">${stars}</g>
    <g transform="translate(792 163) rotate(-21)">
    <ellipse rx="224" ry="50" stroke="#938dff" stroke-width="3" fill="none"/>
    <circle r="121" fill="url(#orb)"/>
    <path d="M-224 0 A224 50 0 0 0 224 0" stroke="#96fbff" stroke-width="9" fill="none"/>
    <circle cx="160" cy="-85" r="16" fill="#fca7da"/></g>
    <g font-family="DejaVu Sans,sans-serif" fill="#a2fdff"><text x="54" y="86" font-size="21" letter-spacing="6">JOYBOYSER  /  02</text>
    <text x="48" y="197" font-size="98" font-weight="bold" fill="white">SHADOW</text>
    <text x="55" y="256" font-size="25" letter-spacing="6">MD   ·   COMMANDS</text></g></svg>`;
    cached=require('sharp')(Buffer.from(svg)).jpeg({quality:86}).toBuffer();
    return cached;
};
