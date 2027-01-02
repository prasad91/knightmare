const fs=require('fs'),read=f=>fs.readFileSync('src/'+f,'utf8')
const js=read('game.js'),html=read('index.html').replace('<link rel="stylesheet" href="heather.css">',()=>'<style>'+read('heather.css')+'</style>').replace('<script src="game.js"></script>',()=>'<script>'+js+'</script>')
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js','const html='+JSON.stringify(html)+'\n'+js.slice(js.indexOf('function initial'),js.indexOf('function evaluate'))+read('server.js'))
