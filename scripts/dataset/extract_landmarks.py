"""Extract MediaPipe hand landmarks from the reference ISL sign images.

Usage (from repo root):
    pip install "mediapipe==0.10.21" opencv-python-headless numpy
    python scripts/dataset/extract_landmarks.py

Reads  artifacts/sign-world/public/media/sign-images/<LETTER>.png
Writes artifacts/sign-world/public/data/isl-landmarks.json

Coordinates are stored in "height units": x and z are multiplied by
(width / height) so they are not distorted by the picture's aspect ratio.
The browser applies the same conversion to webcam frames.
"""
import json
import pathlib
import sys

import cv2
import mediapipe as mp

ROOT = pathlib.Path(__file__).resolve().parents[2]
IMG_DIR = ROOT / "artifacts/sign-world/public/media/sign-images"
OUT = ROOT / "artifacts/sign-world/public/data/isl-landmarks.json"

hands = mp.solutions.hands.Hands(
    static_image_mode=True, max_num_hands=2, min_detection_confidence=0.3
)

samples, report = [], {}
for path in sorted(IMG_DIR.glob("[A-Z].png")):
    letter = path.stem
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img is None:
        continue
    if img.shape[2] == 4:  # flatten transparency onto white
        alpha = img[:, :, 3:4] / 255.0
        img = (img[:, :, :3] * alpha + 255 * (1 - alpha)).astype("uint8")
    h, w = img.shape[:2]
    res = hands.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    found = res.multi_hand_landmarks or []
    report[letter] = len(found)
    if not found:
        continue
    hand_list = []
    for lm in found:
        hand_list.append(
            [[round(p.x * w / h, 5), round(p.y, 5), round(p.z * w / h, 5)] for p in lm.landmark]
        )
    samples.append({"letter": letter, "source": "reference-image", "hands": hand_list})

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({"version": 1, "samples": samples}, separators=(",", ":")))
print("hands detected per letter:", report)
print(f"wrote {len(samples)} samples -> {OUT}")
missing = [l for l, n in report.items() if n == 0]
if missing:
    print("NO HAND FOUND (record these with the in-app collector):", missing, file=sys.stderr)
