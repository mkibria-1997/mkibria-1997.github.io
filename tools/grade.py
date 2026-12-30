"""Photo finish: a little contrast and color, like a camera."""
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255
a = np.clip((a - .035) / .93, 0, 1); a = a + .22 * (a * a * (3 - 2 * a) - a) * 1.6
g = a.mean(-1, keepdims=True); a = g + (a - g) * float(sys.argv[3]) ; a *= np.array([1.02, 1., .97])
Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8')).save(sys.argv[2], quality=88, progressive=True, optimize=True)
