# Backdrop Studio

Build a product mock-up from a transparent cut-out and a generated background. Explore lighting variations, preview the composition and download a **768 × 768 PNG**.

**[Open Backdrop Studio on Vercel](https://backdrop-studio-arijit.vercel.app)**

## Make your first mock-up

1. Choose **Colour studio** and select Orchid, Apricot or Cobalt.
2. Select **Shuffle light** to explore variations. Save the palette and seed to recreate a favourite.
3. Choose a transparent PNG or WebP under **Product cut-out**. The browser centres it and adds a soft shadow.
4. Select **Download PNG** to save the composition currently on screen.

For a prompt-based background, choose **Text to scene**, enter a description such as “cool blue studio with a tabletop”, and select **Generate backdrop**.

## How the generators work

| Mode | What generates the image |
| --- | --- |
| Colour studio | A principal component analysis (PCA) model trained on 160 synthetic lighting fields. A seeded sampler combines 14 learned lighting patterns, then applies the selected palette. |
| Text to scene, default web version | The prompt determines the lighting seed. Colour words select the palette, and words such as “tabletop” or “floor” add a surface. This produces a stylised background. |
| Photographic text generation | The local Python app runs pretrained SD-Turbo. The web app can call a separately configured image-inference endpoint. |

Product uploads stay in the browser. The hosted app sends the scene description to its Vercel function when you generate in text mode.

## Run the web app locally

From the repository root, run the following command and open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000
```

Both the colour generator and the built-in stylised text generator work with this static server. To run the optional server-side integration locally, use the Vercel CLI with `vercel dev`.

## Run the Python app

Use Python 3.11 or 3.12. From the repository root:

```sh
cd local
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

On Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`. To enable photographic scenes, install `diffusion.txt` in the same environment. The first generation downloads the model weights. See the [SD-Turbo model card](https://huggingface.co/stabilityai/sd-turbo) for licence and hardware details.

## Deploy on Vercel

Import the GitHub repository, select its root directory and choose the **Other** preset. The web version needs no build command. To enable remote photographic inference, set `SCENE_API_URL` and `SCENE_API_TOKEN` in Vercel and redeploy. The endpoint should accept a JSON object with an `inputs` string and return image bytes. The token is read by the server-side function.

## Repository guide

| Path | Purpose |
| --- | --- |
| `index.html` | Layout, styling and scene controls |
| `studio.js` | Lighting sampler, prompt handling, compositing and PNG export |
| `model.json` | Quantised PCA mean and weighted components |
| `api/scene.js` | Optional server-side image-provider integration |
| `local/` | Python model fitting, Streamlit interface and diffusion dependencies |
