"""Generate square product backdrops with a fitted PCA model or SD-Turbo."""
from functools import lru_cache
import numpy as np
from PIL import Image, ImageOps, ImageFilter

PALETTES = {
    "Apricot": ["#562b41", "#db7974", "#ffd5a1", "#fff3d3"],
    "Cobalt": ["#061932", "#18488c", "#58baca", "#e7fcf1"],
    "Orchid": ["#26133b", "#745aab", "#d991c9", "#fff0db"],
}

@lru_cache(maxsize=1)
def train():
    """Fit a 14-component spatial model to 160 synthetic studio light fields."""
    rng = np.random.default_rng(713)
    y, x = np.mgrid[-1:1:32j, -1:1:32j]
    fields = []
    for _ in range(160):
        field = rng.uniform(-.7,.7)*x + rng.uniform(-.7,.7)*y
        for _ in range(4):
            cx, cy = rng.uniform(-1,1,2)
            width, height = rng.uniform(.15,.95,2)
            field += rng.uniform(-1,1)*np.exp(-((x-cx)/width)**2-((y-cy)/height)**2)
        fields.append(field.ravel())
    samples = np.array(fields)
    mean = samples.mean(axis=0)
    _, singular, axes = np.linalg.svd(samples-mean, full_matrices=False)
    return mean, axes[:14], singular[:14]/np.sqrt(len(samples)-1)

def backdrop(seed, palette):
    mean, axes, scale = train()
    field = (mean + (np.random.default_rng(seed).normal(size=14)*scale) @ axes).reshape(32,32)
    field = (field-field.min()) / max(float(np.ptp(field)), 1e-8)
    light = Image.fromarray(np.uint8(field*255)).resize((768,768), Image.Resampling.BICUBIC)
    colours = [bytes.fromhex(c[1:]) for c in PALETTES[palette]]
    lut = np.stack([np.interp(np.arange(256), [0,85,170,255], [c[i] for c in colours]) for i in range(3)],axis=1).astype("uint8")
    return Image.fromarray(lut[np.asarray(light)])

def composite(background, product):
    canvas = background.convert("RGBA")
    item = ImageOps.exif_transpose(product).convert("RGBA")
    box = item.getchannel("A").getbbox()
    if not box:
        raise ValueError("The product image is fully transparent.")
    item = ImageOps.contain(item.crop(box), (int(canvas.width*.72), int(canvas.height*.72)))
    position = ((canvas.width-item.width)//2, (canvas.height-item.height)//2)
    mask = Image.new("L",canvas.size)
    mask.paste(item.getchannel("A"),(position[0],position[1]+12))
    shadow = Image.new("RGBA", canvas.size)
    shadow.putalpha(mask.filter(ImageFilter.GaussianBlur(12)).point(lambda p: int(.32*p)))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(item,position)
    return canvas.convert("RGB")

@lru_cache(maxsize=1)
def pipeline():
    import torch
    from diffusers import AutoPipelineForText2Image
    device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    dtype = torch.float16 if device == "cuda" else torch.float32
    return AutoPipelineForText2Image.from_pretrained("stabilityai/sd-turbo",torch_dtype=dtype).to(device)

def scene(description, seed):
    import torch
    prompt = "Empty background for a product photograph, open space in the centre. " + description
    return pipeline()(prompt, width=512, height=512, num_inference_steps=3, guidance_scale=0.0,
                      generator=torch.Generator(device="cpu").manual_seed(seed)).images[0]
