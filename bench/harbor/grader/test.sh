#!/bin/bash
set -u
cp /tests/grade.mjs /tests/grader.config.js /opt/grader/
cd /opt/grader
node grade.mjs /app /opt/grader/baseline /opt/grader/grader.config.js /logs/verifier /tests/acceptance.test.ts
