import {defineConfig} from 'vite'
import {page} from './src/page'
export default defineConfig({
 base:'./',server:{host:'127.0.0.1'},
 plugins:[{name:'pelagos-static',transformIndexHtml:{order:'pre',handler:html=>html.replace('<!--DIVE-->',()=>page())}}],
 build:{target:'es2022',modulePreload:false,assetsInlineLimit:0}
})
