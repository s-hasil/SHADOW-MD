const { start } = require('./lib/client');
const CFonts = require('cfonts');

console.clear();
CFonts.say('SHADOW MD', {
    font: 'block',
    align: 'center',
    colors: ['cyan', 'blue'],
    background: 'transparent',
    letterSpacing: 1,
    lineHeight: 1,
    space: true,
    maxLength: '0',
});

CFonts.say('By JoyBoySer', {
    font: 'console',
    align: 'center',
    colors: ['candy'],
});

start().catch(error => {
    console.error('Startup failed:', error.message);
    require('./lib/client').retry();
});

