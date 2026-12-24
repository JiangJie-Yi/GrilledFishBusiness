"""Handwriting, drawn the way a hand draws it (item 1880, the owner's 「員工合照以及美食家簽名可以更細緻、自然、真實些」): no font. Every character is
its strokes in order (STROKES: a hundred units a side, y down, each with how it ends), a line of them written by a person (`Hand`: how
upright, how even, how big his kana are, how far one stroke runs on into the next), laid down by a pen (`PENS`): a brush that swells and
thins, runs dry on a fast stroke (飛白) and pools where it stops; a felt marker, darker where it crosses itself; a gold paint pen; a fine
pen. A stroke's speed comes from its own curve (slow round a bend, fast along a sweep), and its width and its ink from its speed.

Used by blender/wallpieces.py (the signed boards on the wall by the way in). Plain numpy: Blender's own python runs it without Blender.
"""
import math

import numpy as np

# how a stroke ends: t stopped (とめ), h flicked off (はね), r swept out (はらい), d a dot, m a middling lift
STROKES = {
    # kana
    'さ': ['22,34 50,31 78,26 t', '46,12 54,34 66,56 h', '34,62 30,74 40,84 56,86 70,83 t'],
    'ん': ['52,12 40,36 24,84 36,60 48,54 56,64 58,78 68,82 84,62 r'],
    'へ': ['10,58 34,34 44,36 66,56 92,72 r'],
    'か': ['14,40 44,34 60,38 58,62 50,84 40,78 h', '40,12 34,44 14,84 r', '74,34 84,48 88,58 d'],
    'が': ['12,42 40,35 55,40 54,62 46,84 36,78 h', '37,14 31,44 12,84 r', '68,38 78,50 82,60 d', '76,12 82,22 d', '89,7 95,17 d'],
    'の': ['52,28 46,54 30,76 18,64 22,40 46,22 72,28 84,50 76,72 54,86 r'],
    'く': ['64,12 48,32 30,48 46,66 66,88 t'],
    'ら': ['40,10 52,16 60,22 d', '34,32 30,50 26,66 44,52 62,50 74,62 68,80 46,90 r'],
    'り': ['30,18 27,38 30,56 38,48 h', '66,14 70,40 64,66 46,90 r'],
    'お': ['16,34 40,30 56,28 t', '38,12 38,50 36,78 22,80 20,66 40,54 62,50 78,62 72,80 54,86 r', '72,20 82,28 88,36 d'],
    'め': ['28,26 34,52 46,76 r', '62,16 52,50 34,78 20,72 22,50 44,34 68,36 82,54 76,74 56,88 r'],
    'で': ['16,28 48,24 84,20 60,34 46,54 52,74 76,84 r', '72,46 78,54 d', '86,42 92,50 d'],
    'と': ['36,12 42,28 48,42 t', '78,30 50,44 28,62 32,78 56,84 80,80 t'],
    'う': ['42,10 52,14 60,18 d', '26,38 46,32 66,34 72,50 62,72 40,92 r'],
    'ま': ['24,28 50,26 76,24 t', '26,46 50,44 74,42 t', '52,10 52,50 50,74 36,84 26,76 38,68 56,74 78,86 t'],
    'た': ['14,32 34,30 54,27 t', '36,10 28,48 12,86 r', '54,48 68,46 82,46 t', '50,70 54,82 70,86 90,84 t'],
    'す': ['10,30 50,28 90,26 t', '56,10 57,38 52,60 40,60 40,48 54,46 60,60 52,80 36,94 r'],
    'み': ['24,22 48,20 40,48 22,76 14,66 30,56 58,62 88,74 r', '74,40 70,64 52,92 r'],
    'き': ['24,28 50,25 72,20 t', '22,46 50,43 78,37 t', '42,10 52,34 68,60 h', '32,66 28,76 40,86 68,86 t'],
    'や': ['10,46 40,34 72,28 84,42 72,56 56,54 h', '50,10 56,18 62,26 d', '30,22 44,56 54,92 t'],
    'し': ['36,12 34,46 36,74 52,86 82,66 r'],
    'な': ['16,28 34,27 50,24 t', '36,10 30,36 14,62 r', '68,20 80,28 86,38 d', '62,42 62,66 60,82 44,86 38,76 54,70 72,76 86,88 t'],
    'よ': ['54,38 68,36 80,34 t', '54,10 54,50 52,76 38,84 28,76 40,68 60,74 80,88 t'],
    'ご': ['28,30 50,26 70,28 58,36 t', '24,64 26,80 50,86 78,82 t', '76,10 82,20 d', '88,6 94,15 d'],
    'ち': ['16,30 46,27 78,24 t', '44,10 36,38 24,62 46,50 68,50 76,64 66,80 40,92 r'],
    'そ': ['28,18 70,14 48,34 20,50 80,44 52,56 44,74 66,88 t'],
    '！': ['52,10 50,36 48,60 r', '46,82 50,90 d'],
    # numbers and the like
    '0': ['54,12 32,26 28,60 44,88 66,74 72,34 52,11 r'], '1': ['50,10 48,50 46,90 r'], '2': ['28,28 46,12 66,26 56,54 28,86 46,82 76,84 r'],
    '3': ['30,20 52,12 64,28 46,44 66,58 58,84 28,84 r'], '4': ['54,10 24,60 80,56 t', '60,34 56,92 t'], '5': ['34,16 30,44 54,42 68,62 54,86 28,82 r', '34,15 72,11 t'],
    '6': ['62,10 36,40 30,72 48,88 66,72 54,54 34,64 r'], '7': ['24,18 74,14 56,50 46,90 r'], '8': ['66,18 42,12 34,30 60,54 64,78 44,88 32,70 58,42 66,20 r'],
    '9': ['68,22 46,12 34,32 48,46 68,28 66,60 54,90 r'], '.': ['46,86 50,89 d'], '/': ['72,8 28,94 r'], '&': ['80,84 38,30 46,12 60,22 32,62 40,86 74,54 r'],
    'T': ['18,16 84,12 t', '50,14 46,88 t'], 'o': ['50,42 28,56 34,82 58,82 66,58 48,42 r'], '、': ['44,74 54,88 d'], '♡': ['50,34 34,14 14,30 26,60 50,88 78,56 84,28 66,14 49,36 r'],
    # kanji, as they're written quickly by hand
    '火': ['24,38 27,50 d', '76,34 68,48 r', '50,14 49,44 38,68 14,90 r', '50,50 62,70 88,88 r'],
    '鉢': ['28,10 20,24 6,38 r', '29,14 38,22 46,32 t', '16,40 28,38 38,37 t', '12,54 27,52 40,50 t', '27,40 27,84 t', '15,62 19,72 d', '38,59 34,70 d', '8,88 26,84 46,80 t',
           '52,32 72,29 94,27 t', '73,8 73,50 73,94 t', '71,32 62,54 48,70 r', '75,32 84,50 97,66 r', '62,72 74,71 86,70 t'],
    '江': ['20,20 28,27 d', '12,42 21,48 d', '14,84 22,76 34,58 h', '44,28 62,26 84,24 t', '64,27 63,50 62,78 t', '38,80 62,79 92,77 t'],
    '大': ['14,38 50,34 86,30 t', '50,10 48,40 34,66 10,90 r', '50,42 64,66 92,88 r'],
    '将': ['18,22 24,34 d', '10,62 20,54 30,48 h', '32,12 32,50 31,90 t', '58,10 52,20 44,30 r', '60,14 80,14 68,30 46,42 r', '62,20 66,26 d', '42,54 66,52 94,50 t', '74,42 75,66 74,90 62,82 h', '52,62 58,70 d'],
    '魚': ['44,6 34,20 16,34 r', '42,16 64,15 54,30 t', '24,34 25,62 t', '26,34 76,32 75,60 t', '50,34 50,60 t', '27,47 74,46 t', '26,62 75,60 t', '16,78 13,90 d', '36,76 40,88 d', '56,75 62,87 d', '76,73 88,87 d'],
    '主': ['46,8 54,16 d', '22,30 50,28 78,26 t', '26,54 50,52 74,51 t', '50,30 50,84 t', '10,87 50,85 90,83 t'],
    '役': ['34,10 24,24 10,36 r', '36,30 26,46 8,60 r', '25,50 25,90 t', '56,12 55,28 44,42 r', '57,14 76,13 77,30 90,34 h', '46,52 74,50 62,72 40,90 r', '50,58 66,74 92,90 r'],
    '店': ['50,6 54,14 d', '18,24 52,21 88,19 t', '22,24 20,56 8,90 r', '54,30 54,58 t', '55,43 70,42 80,41 t', '38,60 40,86 t', '38,60 78,58 74,84 t', '41,85 75,83 t'],
    '令': ['50,8 34,30 8,50 r', '51,10 66,30 94,48 r', '42,42 52,48 d', '30,60 66,57 56,74 h', '48,66 54,78 60,92 t'],
    '和': ['40,10 28,18 14,22 r', '8,36 28,34 50,31 t', '29,18 29,90 t', '28,38 20,54 6,68 r', '31,40 40,50 48,58 t', '60,36 62,76 t', '60,36 90,34 87,74 t', '62,75 88,73 t'],
    '七': ['12,50 50,42 88,34 t', '46,10 46,60 52,80 72,84 88,78 88,66 h'],
    '年': ['34,6 26,22 12,36 r', '28,22 56,20 80,18 t', '26,44 52,42 76,40 t', '27,44 27,64 t', '8,66 50,63 94,60 t', '54,21 54,60 54,96 r'],
    '師': ['28,6 20,16 d', '16,20 17,78 t', '16,20 38,19 37,38 t', '18,39 37,38 t', '18,54 40,53 39,74 t', '18,76 40,74 t', '48,16 70,14 94,12 t', '52,32 53,72 t', '52,32 90,30 90,70 82,66 h', '71,15 71,96 r'],
    '走': ['26,22 50,20 74,18 t', '50,6 50,40 t', '12,42 50,40 88,38 t', '51,42 52,78 t', '53,60 66,59 76,58 t', '32,54 28,72 10,92 r', '28,74 48,88 94,90 r'],
    '黒': ['24,12 25,46 t', '24,12 76,10 74,44 t', '26,28 74,26 t', '26,45 74,43 t', '50,12 50,66 t', '22,56 50,54 78,53 t', '8,69 50,67 92,65 t', '18,80 12,92 d', '36,80 40,92 d', '56,79 62,91 d', '76,77 88,90 d'],
    '川': ['24,16 24,48 10,86 r', '50,20 50,68 t', '78,10 78,50 78,94 r'],
    '焼': ['10,34 14,46 d', '36,28 30,42 d', '24,12 24,46 6,84 r', '24,52 34,68 t', '46,18 68,16 90,14 t', '68,4 68,28 t', '56,20 54,40 t', '82,18 82,38 t', '42,32 68,30 96,28 t', '42,54 68,52 96,50 t', '60,54 58,74 42,92 r', '76,53 76,80 84,88 96,84 96,74 h'],
    '評': ['24,8 28,16 d', '8,24 40,22 t', '14,36 36,35 t', '14,47 36,46 t', '14,60 16,84 t', '14,60 36,58 35,82 t', '16,83 35,81 t', '50,18 72,16 90,14 t', '56,28 62,42 d', '86,24 78,40 d', '46,54 70,52 97,50 t', '72,17 72,94 t'],
    '論': ['24,8 28,16 d', '6,24 38,22 t', '12,36 34,35 t', '12,47 34,46 t', '12,60 14,84 t', '12,60 34,58 33,82 t', '14,83 33,81 t', '70,6 60,22 44,34 r', '71,8 82,22 98,32 r', '60,36 82,35 t', '50,50 50,92 t', '50,50 92,48 92,88 86,84 h', '52,68 90,67 t', '64,50 64,84 t', '78,50 78,84 t'],
    '家': ['50,4 50,14 d', '14,20 12,34 d', '14,22 88,19 80,32 h', '28,38 74,36 t', '52,38 40,50 18,62 r', '42,50 56,66 50,92 38,86 h', '46,60 32,72 12,82 r', '52,72 36,84 14,94 r', '82,44 72,54 60,60 r', '58,58 72,76 94,88 r'],
    '炭': ['50,4 50,24 t', '24,12 25,26 76,24 t', '76,10 76,24 t', '14,36 86,33 t', '24,36 20,62 6,88 r', '34,52 37,62 d', '74,48 66,60 d', '54,42 52,66 30,94 r', '54,66 66,80 92,94 r'],
    '香': ['62,6 42,12 24,14 r', '10,26 50,24 90,22 t', '50,12 50,50 t', '48,28 32,42 8,52 r', '52,28 68,40 92,50 r', '30,58 31,92 t', '30,58 70,56 69,90 t', '32,74 69,73 t', '32,91 69,89 t'],
    '一': ['10,52 50,48 90,46 t'],
    '周': ['22,14 22,56 8,92 r', '22,14 82,12 83,88 72,82 h', '36,32 68,30 t', '52,20 52,48 t', '32,48 72,46 t', '38,60 40,80 t', '38,60 66,58 64,78 t', '40,79 65,77 t'],
    '健': ['24,8 18,28 6,46 r', '18,34 18,92 t', '52,18 84,16 84,38 t', '44,28 94,26 t', '52,39 84,38 t', '50,50 86,48 t', '46,62 92,60 t', '68,6 68,76 t', '30,24 42,23 34,44 42,46 36,66 24,86 r', '30,62 48,84 96,88 r'],
    '結': ['26,6 16,20 30,24 t', '34,16 10,44 40,40 t', '25,42 25,90 t', '14,56 8,74 d', '34,54 42,68 d', '46,26 72,24 96,22 t', '71,8 71,44 t', '52,46 90,44 t', '54,60 56,88 t', '54,60 88,58 86,86 t', '56,87 86,85 t'],
    '衣': ['50,6 52,16 d', '14,28 50,25 86,23 t', '48,27 36,46 10,64 r', '36,48 36,84 52,74 h', '74,38 60,50 r', '50,42 64,68 94,90 r'],
    '好': ['30,12 22,40 14,58 28,66 44,84 t', '42,32 34,62 10,90 r', '6,40 48,34 t', '56,20 88,18 72,38 t', '72,38 75,64 72,90 60,82 h', '50,54 74,51 98,48 t'],
    '吃': ['10,32 13,64 t', '10,32 36,30 34,62 t', '13,64 35,62 t', '58,8 52,26 42,42 r', '56,24 92,21 t', '50,44 84,41 62,64 50,84 62,92 92,88 94,74 h'],
    '到': ['8,16 56,13 t', '30,16 16,38 50,34 t', '42,26 52,40 d', '14,56 50,53 t', '32,40 32,80 t', '6,86 56,78 h', '70,20 70,62 t', '90,8 90,92 78,84 h'],
    '想': ['8,18 48,16 t', '28,6 28,56 t', '27,20 18,36 6,46 r', '30,24 44,38 t', '58,10 59,54 t', '58,10 88,8 87,52 t', '60,24 86,23 t', '60,38 86,37 t', '60,53 86,51 t', '16,70 10,86 d', '30,66 34,86 54,92 72,88 70,76 h', '48,62 54,72 d', '80,64 90,78 d'],
    '哭': ['16,10 18,32 t', '16,10 42,9 40,31 t', '18,32 40,31 t', '58,9 60,31 t', '58,9 84,8 82,30 t', '60,31 82,30 t', '8,52 50,48 92,45 t', '50,34 48,58 32,78 8,94 r', '52,52 66,76 94,94 r', '72,34 82,42 d'],
    '小': ['50,8 51,50 50,90 38,82 h', '26,36 22,52 10,68 r', '72,34 82,48 92,64 t'],
    '雨': ['12,16 88,13 t', '20,32 21,88 t', '20,32 82,29 83,86 74,80 h', '50,15 50,88 t', '32,44 38,52 d', '32,62 38,70 d', '62,42 68,50 d', '62,60 68,68 d'],
    '林': ['6,32 46,29 t', '27,8 27,94 t', '26,34 18,54 4,70 r', '29,36 42,54 t', '52,30 96,27 t', '73,6 73,96 t', '72,32 62,56 46,76 r', '75,34 84,56 98,74 r'],
    '給': ['26,6 16,20 30,24 t', '34,16 10,44 40,40 t', '25,42 25,90 t', '14,56 8,74 d', '34,54 42,68 d', '70,8 58,26 42,40 r', '71,10 82,26 98,38 r', '58,44 84,42 t', '54,58 56,88 t', '54,58 88,56 86,86 t', '56,87 86,85 t'],
    '老': ['24,20 72,17 t', '48,6 48,38 t', '10,40 90,36 t', '80,10 56,40 10,74 r', '66,54 40,66 t', '38,52 38,80 52,90 84,86 86,74 h'],
    '闆': ['12,10 12,94 t', '12,10 40,9 40,32 t', '14,20 40,19 t', '14,32 40,31 t', '60,9 60,31 t', '60,9 90,8 90,90 80,84 h', '62,19 90,18 t', '62,31 90,30 t', '38,42 64,41 62,54 40,55 38,42 t', '26,64 46,63 44,80 28,81 26,64 t', '56,63 78,62 76,79 58,80 56,63 t'],
    '加': ['8,32 46,28 44,60 40,84 28,78 h', '28,8 26,44 6,90 r', '60,28 62,80 t', '60,28 90,26 88,78 t', '62,79 88,77 t'],
    '油': ['18,12 28,20 d', '8,36 18,43 d', '8,84 18,74 30,54 h', '42,32 44,88 t', '42,32 92,30 90,86 t', '66,8 66,86 t', '44,58 90,57 t', '44,87 90,85 t'],
    '阿': ['12,12 12,94 t', '12,12 36,11 26,36 38,56 26,64 h', '44,18 98,15 t', '50,38 52,64 t', '50,38 72,37 70,62 t', '52,63 70,62 t', '86,16 86,92 74,84 h'],
    '翔': ['14,8 20,18 d', '40,6 34,18 d', '8,26 48,24 t', '10,42 46,40 t', '4,60 52,57 t', '29,26 28,64 12,94 r', '58,20 74,19 74,84 66,78 h', '60,36 66,46 d', '58,64 70,54 h', '80,18 97,17 97,84 89,78 h', '82,34 88,44 d', '80,62 92,52 h'],
    '長': ['30,8 31,54 t', '30,8 78,6 t', '32,22 74,21 t', '32,36 74,35 t', '8,54 92,50 t', '34,54 34,90 52,78 h', '82,60 68,70 r', '48,54 64,76 94,92 r'],
    '来': ['20,22 80,19 t', '32,30 38,42 d', '68,28 60,40 d', '8,50 92,46 t', '50,6 50,94 t', '48,50 32,70 8,86 r', '52,50 68,70 94,86 r'],
    '美': ['34,6 40,16 d', '66,4 58,16 d', '20,20 80,18 t', '26,34 74,32 t', '14,48 86,45 t', '50,20 50,60 t', '10,64 90,60 t', '50,62 36,80 10,94 r', '52,64 66,78 94,92 r'],
    '咲': ['8,32 11,66 t', '8,32 32,30 30,64 t', '11,66 31,64 t', '52,10 58,22 d', '84,6 76,20 d', '44,28 92,25 t', '38,50 98,46 t', '68,28 64,56 38,90 r', '69,52 80,74 98,90 r'],
    '阪': ['12,12 12,94 t', '12,12 36,11 26,36 38,56 26,64 h', '46,18 94,15 t', '52,18 50,56 36,90 r', '54,40 86,38 72,66 46,92 r', '58,50 74,74 98,92 r'],
    '串': ['26,14 28,36 t', '26,14 74,12 72,34 t', '28,36 72,34 t', '16,50 18,74 t', '16,50 84,47 82,72 t', '18,74 82,72 t', '50,2 50,98 r'],
    '煙': ['10,34 14,46 d', '34,28 28,42 d', '22,12 22,46 6,84 r', '22,52 32,68 t', '44,14 96,11 t', '50,26 52,50 t', '50,26 90,24 88,48 t', '62,13 62,48 t', '76,13 76,47 t', '52,50 88,48 t', '48,68 92,66 t', '70,52 70,88 t', '42,90 98,87 t'],
    '夜': ['50,4 52,14 d', '10,20 90,17 t', '32,24 22,44 6,60 r', '22,46 22,94 t', '56,26 48,44 36,56 r', '54,38 82,36 66,66 36,94 r', '52,50 60,58 d', '52,52 70,78 96,94 r'],
    '青': ['18,16 82,13 t', '24,29 76,27 t', '8,43 92,40 t', '50,4 50,42 t', '28,54 26,94 t', '28,54 74,52 74,92 64,86 h', '30,66 73,65 t', '30,78 73,77 t'],
    '嵐': ['50,2 50,22 t', '26,10 27,24 76,22 t', '76,8 76,22 t', '18,34 16,66 4,94 r', '18,34 84,31 82,70 96,92 98,78 h', '62,40 40,46 t', '36,54 37,68 t', '36,54 66,53 64,67 t', '50,44 50,84 t', '30,86 66,82 t', '64,76 72,88 d'],
    '桜': ['6,30 42,27 t', '25,6 25,94 t', '24,32 16,54 4,70 r', '27,34 38,50 t', '52,8 58,20 d', '68,6 72,18 d', '92,6 82,22 d', '68,28 58,56 72,66 92,90 t', '86,40 76,68 46,94 r', '44,48 98,44 t'],
    '度': ['50,4 54,12 d', '16,20 90,16 t', '20,20 18,56 6,92 r', '32,36 84,33 t', '46,26 47,50 t', '68,25 68,49 t', '47,50 68,49 t', '36,62 76,59 58,80 24,95 r', '42,66 62,82 92,94 r'],
    '軒': ['8,16 48,14 t', '14,28 15,56 t', '14,28 44,27 42,54 t', '15,41 42,40 t', '15,55 42,54 t', '4,70 52,67 t', '28,6 28,94 t', '58,24 92,22 t', '52,50 98,46 t', '75,23 75,94 t'],
    '目': ['28,12 29,88 t', '28,12 72,10 71,86 t', '30,36 71,35 t', '30,60 71,59 t', '30,87 71,85 t'],
    '百': ['12,16 88,13 t', '52,16 44,32 t', '26,34 27,92 t', '26,34 74,32 73,90 t', '28,62 73,61 t', '28,91 73,89 t'],
    '員': ['36,6 37,22 t', '36,6 66,5 64,21 t', '37,22 64,21 t', '26,32 27,74 t', '26,32 74,30 73,73 t', '28,45 73,44 t', '28,58 73,57 t', '27,74 73,73 t', '38,78 16,94 r', '60,78 84,94 r'],
    '工': ['22,24 50,22 78,20 t', '50,23 50,78 t', '10,82 50,80 90,78 t'],
    '旅': ['22,6 28,16 d', '6,26 44,23 t', '24,26 22,56 6,90 r', '24,46 40,44 38,82 28,78 h', '58,6 46,30 r', '56,18 94,14 t', '86,30 58,40 t', '58,40 58,88 70,78 h', '66,42 78,70 96,92 r', '90,48 76,60 r'],
    '遊': ['12,10 20,20 d', '8,34 24,32 14,56 26,62 14,80 r', '10,82 40,90 96,88 r', '38,8 42,16 d', '28,24 56,22 t', '40,24 38,48 28,72 r', '40,38 52,37 50,70 44,66 h', '68,6 60,24 r', '66,16 94,14 t', '62,32 86,30 74,44 t', '76,44 77,74 66,70 h', '60,54 96,51 t'],
    '社': ['24,6 30,16 d', '10,28 40,26 24,48 6,66 r', '26,46 26,94 t', '30,50 42,62 d', '52,36 90,34 t', '71,10 71,84 t', '46,86 96,84 t'],
    '行': ['34,8 22,22 8,34 r', '36,30 24,48 6,64 r', '25,50 25,94 t', '52,20 88,18 t', '46,44 96,41 t', '74,43 74,90 60,82 h'],
    '開': ['12,10 12,94 t', '12,10 40,9 40,32 t', '14,20 40,19 t', '14,32 40,31 t', '60,9 60,31 t', '60,9 90,8 90,90 80,84 h', '62,19 90,18 t', '62,31 90,30 t', '38,48 66,47 t', '32,63 72,61 t', '46,48 44,70 34,86 r', '60,48 60,88 t'],
    '祝': ['24,6 30,16 d', '10,28 40,26 24,48 6,66 r', '26,46 26,94 t', '30,50 42,62 d', '54,14 56,46 t', '54,14 88,12 86,44 t', '56,45 86,43 t', '62,46 58,72 42,92 r', '78,45 78,80 86,90 98,86 98,74 h'],
    '紀': ['26,6 16,20 30,24 t', '34,16 10,44 40,40 t', '25,42 25,90 t', '14,56 8,74 d', '34,54 42,68 d', '54,20 86,18 84,44 t', '56,46 84,44 t', '56,46 54,82 66,90 92,88 94,70 h'],
    '記': ['24,8 28,16 d', '8,24 40,22 t', '14,36 36,35 t', '14,47 36,46 t', '14,60 16,84 t', '14,60 36,58 35,82 t', '16,83 35,81 t', '54,16 88,14 86,40 t', '56,42 86,40 t', '56,42 54,82 66,90 92,88 94,70 h'],
    '念': ['50,4 32,24 8,38 r', '51,6 68,22 94,34 r', '40,28 62,27 t', '32,42 66,40 54,56 h', '16,66 10,84 d', '32,62 36,86 56,92 74,88 72,74 h', '50,60 56,70 d', '82,62 92,78 d'],
}
KANA = set('さんへかがのくらりおめでとうまたすみきやしなよごちそ')


def _hash(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + int(seed) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0


def noise(x, y, seed=0):
    """value noise, 0..1"""
    ix, iy = np.floor(x), np.floor(y)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    ix, iy = ix.astype(np.int64), iy.astype(np.int64)
    a, b, c, d = _hash(ix, iy, seed), _hash(ix + 1, iy, seed), _hash(ix, iy + 1, seed), _hash(ix + 1, iy + 1, seed)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def fbm(x, y, seed=0, octaves=4):
    out, k, n = 0.0, 0.5, 0.0
    for i in range(octaves):
        out = out + k * noise(x * 2 ** i, y * 2 ** i, seed + i * 17)
        n += k
        k *= 0.5
    return out / n


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(pts, step):
    """a smooth way through the points (x, y[, pressure]) (Catmull-Rom, centripetal), a point every `step`"""
    P = np.array([(p[0], p[1], p[2] if len(p) > 2 else 1.0) for p in pts], float)
    if len(P) == 1:
        P = np.vstack([P, P + [0.01, 0.01, 0]])
    keep = np.r_[True, np.hypot(*(np.diff(P[:, :2], axis=0).T)) > 1e-6]
    P = P[keep]
    if len(P) == 1:
        P = np.vstack([P, P + [0.01, 0.01, 0]])
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        d = [max(1e-4, np.hypot(*(b[:2] - a[:2])) ** 0.5) for a, b in ((p0, p1), (p1, p2), (p2, p3))]
        t0, t1, t2, t3 = 0, d[0], d[0] + d[1], d[0] + d[1] + d[2]
        t = np.linspace(t1, t2, 24, endpoint=False)[:, None]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    out.append(P[-1:])
    C = np.vstack(out)
    s = np.r_[0, np.cumsum(np.hypot(*(np.diff(C[:, :2], axis=0).T)))]
    n = max(3, int(s[-1] / step) + 1)
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, C[:, k]) for k in range(3)], 1), u


# a pen: its width (of the size written), how its width goes with its speed, how it starts and ends, how dry it runs, its colour
PENS = {
    'brush': dict(w=0.088, thin=0.5, enter=0.55, dry=0.72, bristles=15, soft=1.3, col=(0.055, 0.05, 0.05), cross=0.0, press=0.2),
    'marker': dict(w=0.05, thin=0.12, enter=0.92, dry=0.24, bristles=9, soft=0.8, col=(0.06, 0.06, 0.075), cross=0.35, press=0.05),
    'fine': dict(w=0.03, thin=0.25, enter=0.8, dry=0.12, bristles=5, soft=0.8, col=(0.08, 0.13, 0.42), cross=0.25, press=0.1),
    'gold': dict(w=0.052, thin=0.16, enter=0.9, dry=0.3, bristles=8, soft=0.7, col=(0.86, 0.68, 0.33), cross=0.0, press=0.06),
    'pink': dict(w=0.055, thin=0.3, enter=0.75, dry=0.35, bristles=8, soft=0.9, col=(0.83, 0.17, 0.42), cross=0.3, press=0.12),
}


class Sheet:
    """what's written on: a picture (h, w, 3) in 0..1 sRGB, painted into in place; `S` its pixels to a unit of the piece"""
    def __init__(self, img):
        self.img = img
        self.h, self.w = img.shape[:2]
        # (how much ink there is already, for a marker's crossings and for `mask`)
        self.ink = np.zeros((self.h, self.w), np.float32)

    def stroke(self, pts, width, pen='brush', end='t', seed=1, col=None, load=1.0, fast=1.0, alpha=1.0):
        """one stroke through `pts` (pixels, with a pressure of their own if they've one), `width` wide where it's pressed; `end` how it's let
        go; `load` how much ink's on the brush as it starts; `fast` how quick a hand it is"""
        p = PENS[pen]
        C, u = curve(pts, max(0.7, width * 0.1))
        n, L = len(C), max(u[-1], 1e-6)
        rnd = np.random.default_rng(seed)
        # (a hand's own tremor, slower than the stroke, a fortieth of its width)
        tr = width * 0.045
        C[:, 0] += tr * (noise(u / (width * 2.2) + 3.1, u * 0, seed) - 0.5) * 2
        C[:, 1] += tr * (noise(u / (width * 2.2) + 9.7, u * 0, seed + 5) - 0.5) * 2
        # its speed: slow round a bend, quick along a sweep, from a stand and (unless it's flicked off) to one
        d = np.gradient(C[:, :2], axis=0)
        ang = np.unwrap(np.arctan2(d[:, 1], d[:, 0]))
        k = np.abs(np.gradient(ang)) / max(1e-6, L / n)
        k = np.convolve(np.pad(k, 6, mode='edge'), np.ones(13) / 13, 'valid')[:n]
        v = 1 / (1 + 2.6 * k * width)
        v *= 0.35 + 0.65 * ss(0, width * 2.5, u)
        if end in 't':
            v *= 0.4 + 0.6 * ss(0, width * 1.8, L - u)
        v = v * min(1.0, 0.45 + L / (width * 16)) * fast
        # its width: pressed as it's told, thinner as it's quicker, leant on where it starts and stops, drawn off at a flick or a sweep
        r = 0.5 * width * C[:, 2] * (1 + p['thin'] * (0.55 - v))
        a = u / (width * 1.1)
        r *= p['enter'] + (1 - p['enter']) * ss(0, 0.8, a) + p['press'] * np.exp(-((a - 0.55) / 0.5) ** 2)
        if end == 't':
            b = (L - u) / (width * 1.1)
            r *= 1 + p['press'] * 0.8 * np.exp(-((b - 0.35) / 0.45) ** 2) - (1 - p['enter']) * 0.5 * np.exp(-(b / 0.2) ** 2)
        elif end in 'rh':
            tail = L * (0.42 if end == 'r' else 0.22)
            if pen in ('brush', 'pink', 'fine') or end == 'r':
                q = np.clip((L - u) / max(tail, 1e-6), 0, 1)
                low = 0.05 if pen == 'brush' else 0.28 if pen in ('pink', 'fine') else 0.62
                r *= low + (1 - low) * q ** 0.75
                if end == 'r' and pen == 'brush':
                    # (a brush's sweep opens before it lifts)
                    r *= 1 + 0.3 * np.exp(-((L - u - tail * 0.95) / (tail * 0.35 + 1e-6)) ** 2)
        elif end == 'd':
            r *= 0.75 + 0.55 * ss(0, L, u)
        r = np.maximum(r * (1 + 0.05 * (noise(u / width, u * 0 + 7, seed + 2) - 0.5)), 0.35)
        # its ink: drier as it goes, and where it's quick
        wet = load * (1 - 0.5 * np.clip(u / (width * 26), 0, 1))
        dryness = np.clip(p['dry'] * (v * 1.25 - 0.36) + 0.55 * p['dry'] * (1 - wet), 0, 0.93)
        m = float(r.max()) + 3
        x0, x1 = int(max(0, math.floor(C[:, 0].min() - m))), int(min(self.w, math.ceil(C[:, 0].max() + m)))
        y0, y1 = int(max(0, math.floor(C[:, 1].min() - m))), int(min(self.h, math.ceil(C[:, 1].max() + m)))
        if x1 <= x0 or y1 <= y0:
            return
        H, W = y1 - y0, x1 - x0
        sd = np.full((H, W), 1e3, np.float32)
        U, V, D, R = (np.zeros((H, W), np.float32) for _ in range(4))
        for i in range(n - 1):
            ax, ay, bx, by = C[i, 0], C[i, 1], C[i + 1, 0], C[i + 1, 1]
            rr = max(r[i], r[i + 1]) + 2.5
            i0, i1 = max(x0, int(min(ax, bx) - rr)), min(x1, int(max(ax, bx) + rr) + 2)
            j0, j1 = max(y0, int(min(ay, by) - rr)), min(y1, int(max(ay, by) + rr) + 2)
            if i1 <= i0 or j1 <= j0:
                continue
            X, Y = np.meshgrid(np.arange(i0, i1) + 0.5, np.arange(j0, j1) + 0.5)
            ex, ey = bx - ax, by - ay
            l2 = ex * ex + ey * ey + 1e-9
            t = np.clip(((X - ax) * ex + (Y - ay) * ey) / l2, 0, 1)
            qx, qy = X - ax - t * ex, Y - ay - t * ey
            dist = np.hypot(qx, qy)
            rad = r[i] + (r[i + 1] - r[i]) * t
            s = dist - rad
            sl = (slice(j0 - y0, j1 - y0), slice(i0 - x0, i1 - x0))
            m1 = s < sd[sl]
            side = np.sign(ex * qy - ey * qx)
            for A, val in ((sd, s), (U, u[i] + t * (u[i + 1] - u[i])), (V, side * dist / np.maximum(rad, 0.4)), (D, dryness[i] + t * (dryness[i + 1] - dryness[i])), (R, rad)):
                A[sl][m1] = np.broadcast_to(val, m1.shape)[m1]
        soft = p['soft']
        cov = ss(soft * 0.5, -soft * 0.5, sd + (noise(U / 2.5, V * 3, seed + 9) - 0.5) * (0.9 if pen == 'brush' else 0.25))
        # the brush's own hairs: streaks along it, opening where it's dry, the outer hairs first
        hair = 0.62 * noise(V * p['bristles'] * 0.5 + 40, U / (width * 3.2), seed + 21) + 0.38 * noise(V * p['bristles'] * 1.1 + 90, U / (width * 1.3), seed + 33)
        th = D * (0.62 + 0.38 * np.abs(V) ** 2)
        body = ss(th - 0.13, th + 0.1, hair + 0.12)
        body = np.where(D < 0.05, 1, body)
        A = cov * body * alpha
        c = np.array(col if col is not None else p['col'], np.float32)
        view = self.img[y0:y1, x0:x1]
        old = self.ink[y0:y1, x0:x1]
        if pen == 'brush':
            # (ink on paper: darker where it pooled (the stroke's rim and its slow ends), a little brown where it's thin)
            pool = 0.93 + 0.07 * ss(0.55, 0.95, np.abs(V)) - 0.16 * np.clip(D, 0, 1) - 0.05 * fbm((np.arange(x0, x1)[None, :] * 0.06), (np.arange(y0, y1)[:, None] * 0.06), seed)
            A = A * np.clip(pool, 0, 1)
            view[:] = view * (1 - A[..., None]) + c * A[..., None]
        elif pen == 'gold':
            X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
            # (paint stood up a little off the card: lit along its upper side, its flakes glinting)
            lit = 0.86 + 0.2 * noise(X * 0.55, Y * 0.55, 77) + 0.2 * ss(0.2, 1, -V * np.sign(1)) * 0.6 + 0.22 * (noise(X * 0.03, Y * 0.05, 5) - 0.4)
            view[:] = view * (1 - A[..., None]) + np.clip(c * lit[..., None], 0, 1) * A[..., None]
        else:
            # (dye: seen through a little, twice as dark where it's gone over; gathered along its edges)
            a1 = A * (0.86 + 0.1 * ss(0.6, 1.0, np.abs(V)))
            a1 = np.clip(a1 + p['cross'] * a1 * np.clip(old, 0, 1) * 0.5, 0, 0.97)
            view[:] = view * (1 - a1[..., None]) + c * a1[..., None]
        old[:] = np.maximum(old, A)


class Hand:
    """somebody's writing: `slant` how far it leans (radians, + to the right), `uneven` how much each character wanders, `kana` how big their kana
    are beside their kanji, `join` how far a stroke runs on into the next (0..1), `wide` how broad, `fast` how quick, `round_` how far the
    corners are rounded off"""
    def __init__(self, seed, slant=0.0, uneven=0.05, kana=0.82, join=0.0, wide=1.0, fast=1.0, rise=0.0):
        self.seed, self.slant, self.uneven, self.kana, self.join, self.wide, self.fast, self.rise = seed, slant, uneven, kana, join, wide, fast, rise
        self.n = 0

    def write(self, sheet, text, x, y, size, pen='brush', vertical=False, gap=1.0, w=1.0, col=None, load=1.0, alpha=1.0):
        """`text` from (x, y) (its first character's middle), each `size` tall; down the page if `vertical`; back: where the next would be"""
        rnd = np.random.default_rng(self.seed * 131 + self.n)
        self.n += 1
        ink = load
        for ch in text:
            if ch in ' 　':
                x, y = (x, y + size * 0.5 * gap) if vertical else (x + size * 0.4 * gap, y)
                continue
            strokes = STROKES.get(ch)
            if not strokes:
                raise KeyError(ch)
            small = ch in KANA
            narrow = 0.58 if ch in '0123456789o' else 0.34 if ch in '.、' else 0.5 if ch == '！' else 1
            k = size * (self.kana if small else 1) * (1 + self.uneven * (rnd.random() - 0.5) * 1.6)
            turn = self.uneven * (rnd.random() - 0.5) * 1.5
            ox, oy = size * self.uneven * (rnd.random() - 0.5) * 1.4, size * self.uneven * (rnd.random() - 0.5) * 1.4
            wx, wy = [rnd.random() * 9 for _ in range(2)]
            ca, sa = math.cos(turn), math.sin(turn)

            def at(q):
                a, b = (q[0] - 50) / 100, (q[1] - 50) / 100
                # (no two of a character's the same: pushed about a little, smoothly)
                a += self.uneven * 0.5 * (float(noise(np.array(a * 1.7 + wx), np.array(b * 1.7), self.seed)) - 0.5)
                b += self.uneven * 0.5 * (float(noise(np.array(a * 1.7), np.array(b * 1.7 + wy), self.seed + 3)) - 0.5)
                a = a * self.wide - self.slant * b
                b = b - self.rise * a
                a, b = a * ca - b * sa, a * sa + b * ca
                return (x + ox + a * k, y + oy + b * k) + tuple(q[2:])
            way = []
            for s in strokes:
                *pp, end = s.split()
                way.append(([at([float(c) for c in q.split(',')]) for q in pp], end))
            # (a hand that runs on: the next stroke joined to this one by a hair of the pen, where it's near and the hand's free)
            runs = []
            # (a character of many strokes written with less of the brush on the paper)
            thin = 1.0 if pen != 'brush' else min(1.0, 1.25 - 0.045 * len(strokes)) if len(strokes) > 5 else 1.0
            thin = max(0.52, thin)
            for pts, end in way:
                if runs and self.join > 0 and ch != '！' and rnd.random() < self.join:
                    q, e = runs[-1]
                    dx, dy = pts[0][0] - q[-1][0], pts[0][1] - q[-1][1]
                    if math.hypot(dx, dy) < k * 0.62:
                        mid = (q[-1][0] + dx * 0.5 + dy * 0.12, q[-1][1] + dy * 0.5 - dx * 0.12, 0.3)
                        runs[-1] = (q[:-1] + [(q[-1][0], q[-1][1], 0.8), mid] + [(pts[0][0], pts[0][1], 0.72)] + pts[1:], end)
                        continue
                runs.append((pts, end))
            for i, (pts, end) in enumerate(runs):
                sheet.stroke(pts, k * PENS[pen]['w'] * w * thin * (1.1 if small else 1), pen, end, seed=int(rnd.integers(1e6)), col=col, load=ink, fast=self.fast, alpha=alpha)
                ink = max(0.35, ink - 0.012)
            step = size * gap * (self.kana * 1.06 if small else 1.04)
            if vertical:
                y += step
            else:
                x += step * self.wide * narrow
                y -= step * self.rise
        return x, y


def write_png(path, arr):
    """an (h, w, 3 or 4) picture in 0..1"""
    import struct
    import zlib
    a = (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)
    h, w, c = a.shape
    raw = b''.join(b'\0' + a[j].tobytes() for j in range(h))
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, {3: 2, 4: 6}[c], 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))
