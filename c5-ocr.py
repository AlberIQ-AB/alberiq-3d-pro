"""One local OCR job. Image bytes stay in memory, no network requests."""
import sys, os, io, json
from PIL import Image, ImageOps
os.environ["OPENBLAS_NUM_THREADS"]="1"
from rapidocr_onnxruntime import RapidOCR

def read_labels(raw):
    image=Image.open(io.BytesIO(raw),formats=["JPEG","PNG","WEBP"])
    if image.width*image.height>16000000 or min(image.size)<40:
        raise ValueError("image size")
    image=ImageOps.exif_transpose(image).convert("RGB")
    image.thumbnail((2200,2200))
    reader=RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)
    result,_=reader(image)
    return [[s[:140],round(float(conf),3)] for _,s,conf in (result or [])[:160]]

if __name__=="__main__":
    print(json.dumps(read_labels(sys.stdin.buffer.read(8388609))))
