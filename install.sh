#!/bin/bash

pkg update -y && pkg upgrade -y

pkg install nodejs-lts git ffmpeg imagemagick libwebp python make clang -y

npm install

npm start
