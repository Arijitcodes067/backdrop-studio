from io import BytesIO
from secrets import randbelow
import streamlit as st
from PIL import Image
from studio import PALETTES, backdrop, composite, scene

st.set_page_config(page_title="Backdrop Studio", page_icon="🎨", layout="centered")
st.title("Backdrop Studio")
st.write("Create a backdrop for a product photo. Upload a transparent cut-out to place it in the scene.")
mode = st.radio("Generator", ["Colour studio", "Text to scene"], horizontal=True)
if mode == "Colour studio":
    palette = st.selectbox("Palette", list(PALETTES))
else:
    description = st.text_area("Describe the scene", "Warm travertine tabletop, soft morning light, long shadows")
    st.caption("Uses SD-Turbo. The first generation downloads the model.")
product = st.file_uploader("Product cut-out (optional)", type=["png", "webp"])
if "seed" not in st.session_state:
    st.session_state.seed = 42
if st.button("Shuffle seed"):
    st.session_state.seed = randbelow(2**31)
seed = st.number_input("Variation seed", min_value=0, max_value=2**31-1, step=1, key="seed")
if st.button("Generate image", type="primary"):
    try:
        with st.spinner("Generating image…"):
            if mode == "Text to scene" and not description.strip():
                raise ValueError("Enter a scene description.")
            image = backdrop(seed,palette) if mode == "Colour studio" else scene(description,seed)
            if product:
                image = composite(image,Image.open(product))
            output = BytesIO()
            image.save(output,format="PNG")
            st.session_state.result = output.getvalue(), seed
    except ImportError:
        st.error("Text to scene needs the optional packages in diffusion.txt.")
    except (ValueError, OSError, RuntimeError) as error:
        st.error(str(error))
if "result" in st.session_state:
    data, used_seed = st.session_state.result
    st.image(data,caption=f"Generated image · Seed {used_seed}")
    st.download_button("Download PNG",data,f"backdrop-{used_seed}.png","image/png")
else:
    from pathlib import Path
    st.image(backdrop(42,"Orchid"),caption="Colour studio example · Orchid · Seed 42")
