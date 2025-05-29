#!/bin/bash

path="/Users/omichaud/src/esphome/.esphome/build/maindoor-assistant-v2/.pioenvs/maindoor-assistant-v2/"
file="${path}/firmware.ota.bin"
md5file="${path}/firmware.md5"

rm "$md5file"

md5 -q "$file" > "$md5file"
fswatch -o "$file" | while read num; do
  md5 -q "$file" > "$md5file"
  cat "$md5file"
done
