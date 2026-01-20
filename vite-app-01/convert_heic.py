#!/usr/bin/env python3
"""
HEIC to JPEG converter
Usage: python convert_heic.py <input_file> <output_file>
"""

import sys
from PIL import Image
from pillow_heif import register_heif_opener

register_heif_opener()

def convert_heic_to_jpg(input_path, output_path):
    """Convert HEIC file to JPEG"""
    try:
        image = Image.open(input_path)
        image.convert('RGB').save(output_path, 'JPEG', quality=85)
        print(f"✅ Converted {input_path} to {output_path}")
        return True
    except Exception as e:
        print(f"❌ Error: {e}", file=sys.stderr)
        return False

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python convert_heic.py <input_file> <output_file>", file=sys.stderr)
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    
    success = convert_heic_to_jpg(input_file, output_file)
    sys.exit(0 if success else 1)
