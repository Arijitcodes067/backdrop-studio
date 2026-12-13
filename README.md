# Backdrop Studio
Generate product mock-ups with a trained lighting model. Choose a palette and seed, or describe a backdrop. Add a transparent product cut-out and download a 768 × 768 PNG.

## Web app
Vercel serves the static interface and the optional image-inference function. Colour studio samples 14 principal components fitted to 160 procedural lighting fields. The compressed model is included in model.json. When no remote model is configured, text mode uses prompt-derived seeds, colour cues and a tabletop composition to render stylised backgrounds. Product images stay in the browser.

## Photographic diffusion
The original Python application is in local/. Install its requirements and launch it with Streamlit. For photographic text generation, install diffusion.txt. The first request downloads Stability AI SD-Turbo.

    cd local
    python -m pip install -r requirements.txt
    python -m streamlit run app.py

To use a separately hosted diffusion endpoint on Vercel, configure SCENE_API_URL and SCENE_API_TOKEN. The endpoint accepts a JSON inputs string and returns image bytes. Keep the token server-side and configure provider usage limits before enabling paid inference.
