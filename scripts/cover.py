"""Bake the first, fully rendered polar frame for devices without WebGL."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from base64 import b64decode
with sync_playwright() as pw:
    try:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    except Exception:
        browser=pw.chromium.launch()
    for w,h,name in [(1920,1080,'start'),(660,1428,'phone')]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        page.add_init_script("""
            const context=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(type,options){
                return context.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options)
            }
        """)
        page.goto(Path('PELAGOS.html').resolve().as_uri())
        page.mouse.move(w/2,h/2)
        page.wait_for_selector('.rendered canvas')
        page.wait_for_timeout(320)
        data=page.locator('.panorama canvas').evaluate("canvas=>canvas.toDataURL('image/webp',.86)")
        Path('src/'+name+'.webp').write_bytes(b64decode(data.split(',')[1]))
        page.close()
    browser.close()
