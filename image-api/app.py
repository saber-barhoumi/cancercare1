import base64
from io import BytesIO
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image, ImageEnhance
import os
import json
from groq import Groq

app = Flask(__name__)

CORS(app, supports_credentials=True, resources={r"/*": {"origins": ["http://localhost:4200", "http://169.254.6.56:4200"]}})

# ✅ Groq Client
groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))


# =========================
# 🟢 PROCESS IMAGE
# =========================
@app.route("/process-image", methods=["POST"])
def process_image():
    try:
        data = request.json
        if not data or "image" not in data:
            return jsonify({"error": "No image provided"}), 400

        image_data = data["image"]
        if "," in image_data:
            image_data = image_data.split(",")[1]

        img_bytes = base64.b64decode(image_data)
        img = Image.open(BytesIO(img_bytes))

        # 🔧 preprocessing
        img = ImageEnhance.Contrast(img).enhance(1.8)
        img = ImageEnhance.Sharpness(img).enhance(1.5)
        img = ImageEnhance.Brightness(img).enhance(1.1)

        buffer = BytesIO()
        img.save(buffer, format="JPEG")

        processed = base64.b64encode(buffer.getvalue()).decode()

        return jsonify({
            "message": "Image processed successfully",
            "processed_image": processed
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# =========================
# 🟢 ANALYZE IMAGE (GROQ)
# =========================
@app.route("/analyze-image", methods=["POST"])
def analyze_image():
    try:
        data = request.json
        if not data or "image" not in data:
            return jsonify({"error": "No image provided"}), 400

        image_data = data["image"]
        if "," in image_data:
            image_data = image_data.split(",")[1]

        img_bytes = base64.b64decode(image_data)
        img = Image.open(BytesIO(img_bytes))

        # 🔧 preprocessing
        img = ImageEnhance.Contrast(img).enhance(1.8)
        img = ImageEnhance.Sharpness(img).enhance(1.5)

        buffer = BytesIO()
        img.save(buffer, format="JPEG")
        processed = base64.b64encode(buffer.getvalue()).decode()

        # 🧠 Prompt
        prompt = """
Tu es un expert en oncologie et radiologie. Analyse cette image médicale.
Tu dois renvoyer UNIQUEMENT un objet JSON valide, sans aucun texte avant ou après.
Format de réponse obligatoire :

{
  "modality": "ORDONNANCE" | "IRM / MRI" | "SCAN MÉDICAL" | "UNKNOWN",
  "confidence": 0.95,

  // Si IRM / MRI :
  "visualExplanation": "Explique ce qu'on voit en termes simples (ex: 'On observe une zone...')",
  "anatomy": "Zone anatomique (ex: Cerveau, Genou)",
  "structure": "Type de vue (ex: Axiale T2, Sagittale)",

  // Si ORDONNANCE :
  "medications": [{"name": "Nom du médicament", "dosage": "Posologie"}],
  "instructions": "Notes ou conseils du médecin",

  // Si SCAN MÉDICAL :
  "summary": "Résumé complet du rapport",
  "findings": ["Point clé 1", "Point clé 2"]
}
"""

        # 🤖 Groq call
        response = groq_client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{processed}"
                            },
                        },
                    ],
                }
            ],
            temperature=0.1,
            max_tokens=2048,
        )

        result_text = response.choices[0].message.content
        result_text = result_text.replace("```json", "").replace("```", "").strip()

        try:
            result = json.loads(result_text)
        except:
            result = {
                "modality": "UNKNOWN",
                "confidence": 0,
                "raw": result_text
            }

        return jsonify({
            "message": "Analysis done",
            "result": result
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# =========================
# 🟢 TEST ROUTE
# =========================
@app.route("/", methods=["GET"])
def home():
    return jsonify({"status": "API running 🚀"})


# =========================
# 🟢 RUN SERVER (Docker safe)
# =========================
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)