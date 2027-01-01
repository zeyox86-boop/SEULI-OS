#!/usr/bin/env python3
"""
Generate Windows ICO from PNG icons for Tauri MSI bundler.
Creates multi-resolution ICO (16, 32, 48, 64, 128, 256) from 256x256 PNG source.
"""
import struct
import zlib
import sys
import os

def read_png(filepath):
    """Read PNG and extract RGBA pixel data."""
    with open(filepath, 'rb') as f:
        data = f.read()
    
    # Verify PNG signature
    if data[:4] != b'\x89PNG':
        raise ValueError(f"Not a PNG file: {filepath}")
    
    # Parse PNG chunks to find IDAT
    pos = 8  # Skip signature
    chunks = []
    while pos < len(data):
        length = struct.unpack('>I', data[pos:pos+4])[0]
        chunk_type = data[pos+4:pos+8]
        chunk_data = data[pos+8:pos+8+length]
        chunks.append((chunk_type, chunk_data))
        pos += 12 + length
        if chunk_type == b'IEND':
            break
    
    # Extract IHDR
    ihdr_type, ihdr_data = chunks[0]
    width, height = struct.unpack('>II', ihdr_data[:8])
    bit_depth = ihdr_data[8]
    color_type = ihdr_data[9]
    
    # Decompress IDAT chunks
    idat_data = b''
    for chunk_type, chunk_data in chunks:
        if chunk_type == b'IDAT':
            idat_data += chunk_data
    
    raw = zlib.decompress(idat_data)
    
    # Parse scanlines (filter byte + pixel data)
    if color_type == 6:  # RGBA
        bpp = 4
    elif color_type == 2:  # RGB
        bpp = 3
    else:
        raise ValueError(f"Unsupported color type: {color_type}")
    
    pixels = []
    pos = 0
    for y in range(height):
        filter_byte = raw[pos]
        pos += 1
        row = []
        for x in range(width):
            if bpp == 4:
                r, g, b, a = raw[pos:pos+4]
                pos += 4
            else:
                r, g, b = raw[pos:pos+3]
                a = 255
                pos += 3
            row.append((r, g, b, a))
        pixels.append(row)
    
    return width, height, pixels

def create_bmp_image(width, height, pixels):
    """Create BMP image data for ICO entry."""
    # BITMAPINFOHEADER
    bmp_header = struct.pack('<IiiHHIIiiII',
        40,              # biSize
        width,           # biWidth
        height * 2,      # biHeight (doubled for ICO: XOR + AND)
        1,               # biPlanes
        32,              # biBitCount
        0,               # biCompression (BI_RGB)
        width * height * 4,  # biSizeImage
        2835,            # biXPelsPerMeter (72 DPI)
        2835,            # biYPelsPerMeter
        0,               # biClrUsed
        0                # biClrImportant
    )
    
    # XOR mask: BGRA pixels, bottom-to-top
    xor_data = b''
    for y in range(height - 1, -1, -1):  # Bottom-to-top
        for x in range(width):
            r, g, b, a = pixels[y][x]
            xor_data += struct.pack('BBBB', b, g, r, a)  # BGRA
    
    # AND mask: 1 bit per pixel, padded to 4-byte rows
    and_row_bytes = ((width + 31) // 32) * 4
    and_data = b'\x00' * (and_row_bytes * height)
    
    return bmp_header + xor_data + and_data

def create_ico(sizes, source_png, output_ico):
    """Create multi-resolution ICO from PNG source."""
    # Read source PNG
    src_width, src_height, pixels = read_png(source_png)
    print(f"Source: {src_width}x{src_height} PNG")
    
    # Build images for each size
    images = []
    for size in sizes:
        if size == src_width:
            img_pixels = pixels
        else:
            # Simple nearest-neighbor resize
            img_pixels = []
            for y in range(size):
                row = []
                for x in range(size):
                    src_x = int(x * src_width / size)
                    src_y = int(y * src_height / size)
                    row.append(pixels[src_y][src_x])
                img_pixels.append(row)
        
        img_data = create_bmp_image(size, size, img_pixels)
        images.append((size, img_data))
    
    # ICO header
    num = len(images)
    header_size = 6
    dir_size = 16 * num
    offset = header_size + dir_size
    
    ico = struct.pack('<HHH', 0, 1, num)
    
    # Directory
    for size, img_data in images:
        w = 0 if size >= 256 else size
        h = 0 if size >= 256 else size
        ico += struct.pack('<BBBBHHII', w, h, 0, 0, 1, 32, len(img_data), offset)
        offset += len(img_data)
    
    # Images
    for _, img_data in images:
        ico += img_data
    
    # Write ICO
    with open(output_ico, 'wb') as f:
        f.write(ico)
    
    print(f"Created: {output_ico} ({len(ico)} bytes, {num} sizes)")

if __name__ == '__main__':
    base_dir = os.path.dirname(os.path.abspath(__file__))
    icons_dir = os.path.join(base_dir, '..', 'icons')
    
    # Find source PNG (prefer 256x256)
    source = os.path.join(icons_dir, '128x128@2x.png')
    if not os.path.exists(source):
        source = os.path.join(icons_dir, '128x128.png')
    if not os.path.exists(source):
        source = os.path.join(icons_dir, '32x32.png')
    
    if not os.path.exists(source):
        print(f"❌ No PNG source found in {icons_dir}", file=sys.stderr)
        sys.exit(1)
    
    output = os.path.join(icons_dir, 'icon.ico')
    sizes = [16, 32, 48, 64, 128, 256]
    
    try:
        create_ico(sizes, source, output)
        print("✅ ICO generation successful")
    except Exception as e:
        print(f"❌ ICO generation failed: {e}", file=sys.stderr)
        sys.exit(1)
