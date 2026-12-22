# Optional rebuild of the bundled web fonts. Requires fontTools[woff].
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shutil import copyfile
folder=Path('src/fonts')
folder.mkdir(exist_ok=True)
for family,style in [('outfit','normal'),('fraunces','italic')]:
    base=Path('node_modules/@fontsource-variable')/family
    copyfile(base/'LICENSE',folder/(family+'-LICENSE.txt'))
    for chars in ['latin','latin-ext']:
        font=TTFont(base/'files'/f'{family}-{chars}-wght-{style}.woff2')
        if family=='fraunces':
            font=instantiateVariableFont(font,{'wght':350})
        options=subset.Options()
        options.hinting=False
        sub=subset.Subsetter(options=options)
        letters = 'ĞğİıŞş' if chars=='latin-ext' else ''.join(chr(i) for i in range(32,256))+'“”‘’…–—←→↓↑↘↗●✓'
        sub.populate(text=letters)
        sub.subset(font)
        font.flavor='woff2'
        font.save(folder/f'{family}-{chars}.woff2')

# Cormorant is only used for the fixed, two-word hero.
base=Path('node_modules/@fontsource/cormorant-garamond')
copyfile(base/'LICENSE',folder/'cormorant-LICENSE.txt')
font=TTFont(base/'files'/'cormorant-garamond-latin-500-normal.woff2')
title=subset.Subsetter(options=options)
title.populate(text='Derin Mavi')
title.subset(font)
font.flavor='woff2'
font.save(folder/'title.woff2')

# Inline the four italic title letters with the opening stylesheet.
font=TTFont(folder/'fraunces-latin.woff2')
title=subset.Subsetter(options=options)
title.populate(text='Mavi')
title.subset(font)
font.flavor='woff2'
font.save(folder/'mavi.woff2')
