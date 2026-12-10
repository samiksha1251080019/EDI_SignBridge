"""Create *independent* test detections: augment each reference photo (small
rotations, zoom, shifts, brightness/blur) and re-run MediaPipe on the result.
Used by the unit test that measures classifier accuracy and picks thresholds.

    python scripts/dataset/make_test_fixtures.py
"""
import json, pathlib, random
import cv2, numpy as np
import mediapipe as mp

ROOT = pathlib.Path(__file__).resolve().parents[2]
IMG_DIR = ROOT / "artifacts/sign-world/public/media/sign-images"
OUT = ROOT / "artifacts/sign-world/src/modules/sign-recognition/__tests__/fixtures/augmented-detections.json"
random.seed(11); np.random.seed(11)
hands = mp.solutions.hands.Hands(static_image_mode=True, max_num_hands=2, min_detection_confidence=0.3)

def load(path):
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img.shape[2] == 4:
        a = img[:, :, 3:4] / 255.0
        img = (img[:, :, :3] * a + 255 * (1 - a)).astype("uint8")
    return img

def augment(img):
    h, w = img.shape[:2]
    ang = random.uniform(-10, 10); sc = random.uniform(0.85, 1.15)
    M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, sc)
    M[0, 2] += random.uniform(-0.06, 0.06) * w; M[1, 2] += random.uniform(-0.06, 0.06) * h
    out = cv2.warpAffine(img, M, (w, h), borderValue=(235, 235, 235))
    out = cv2.convertScaleAbs(out, alpha=random.uniform(0.8, 1.2), beta=random.uniform(-25, 25))
    if random.random() < 0.5:
        out = cv2.GaussianBlur(out, (3, 3), 0)
    return out

fixtures = []
for path in sorted(IMG_DIR.glob("[A-Z].png")):
    base = load(path); h, w = base.shape[:2]
    for _ in range(12):
        res = hands.process(cv2.cvtColor(augment(base), cv2.COLOR_BGR2RGB))
        found = res.multi_hand_landmarks or []
        if not found:
            continue
        fixtures.append({"letter": path.stem, "hands": [
            [[round(p.x * w / h, 5), round(p.y, 5), round(p.z * w / h, 5)] for p in lm.landmark] for lm in found]})
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(fixtures, separators=(",", ":")))
print(len(fixtures), "augmented detections ->", OUT)
