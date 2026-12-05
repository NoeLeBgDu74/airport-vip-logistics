@echo off
title AIRPORT VIP LOGISTICS - NewGen Studio
cd /d "%~dp0"
start "" http://localhost:8210
node serve.js 8210
