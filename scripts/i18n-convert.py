#!/usr/bin/env python3
"""컴포넌트의 `const X = ko ? A : B;` 삼항 복사본을 `pick(lang, {ko,en,ja,zh})` 로 바꾸는 일회용 도구.

  python3 scripts/i18n-convert.py <file> <varname> <ja-snippet-file> <zh-snippet-file>

ja/zh 스니펫 파일은 EN 쪽 리터럴과 같은 모양(배열 또는 객체)의 소스 텍스트다.
"""
import re
import sys


def split_top(text, marker='\n  : '):
    """`const X = ko\n  ? <A>\n  : <B>;` 에서 A, B 원문을 꺼낸다."""
    start = text.index('? ')
    # A 의 끝: depth 0 에서 나오는 marker
    depth = 0
    i = start + 2
    a_start = i
    quote = None
    while i < len(text):
        ch = text[i]
        if quote:
            if ch == '\\':
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if ch in "'\"`":
            quote = ch
            i += 1
            continue
        if ch in '[{(':
            depth += 1
        elif ch in ']})':
            depth -= 1
        elif depth == 0 and text.startswith(marker, i):
            a = text[a_start:i]
            b_start = i + len(marker)
            # B 의 끝: depth 0 의 ';'
            depth = 0
            j = b_start
            quote = None
            while j < len(text):
                c = text[j]
                if quote:
                    if c == '\\':
                        j += 2
                        continue
                    if c == quote:
                        quote = None
                    j += 1
                    continue
                if c in "'\"`":
                    quote = c
                    j += 1
                    continue
                if c in '[{(':
                    depth += 1
                elif c in ']})':
                    depth -= 1
                elif depth == 0 and c == ';':
                    return a, text[b_start:j], j + 1
                j += 1
            raise SystemExit('end not found')
        i += 1
    raise SystemExit('marker not found')


def main():
    path, varname, ja_file, zh_file = sys.argv[1:5]
    src = open(path, encoding='utf-8').read()
    ja = open(ja_file, encoding='utf-8').read().strip()
    zh = open(zh_file, encoding='utf-8').read().strip()

    head = f'const {varname} = ko'
    start = src.index(head)
    ko_part, en_part, after = split_top(src[start:])
    prefix = src[:start] + f'const {varname}'
    rest = src[start + after:]

    def indent(block, pad='  '):
        lines = block.strip('\n').split('\n')
        return '\n'.join(pad + line if line.strip() else line for line in lines)

    new = (
        f'{prefix} = pick(lang, {{\n'
        f'  ko: {indent(ko_part)},\n'
        f'  en: {indent(en_part)},\n'
        f'  ja: {indent(ja)},\n'
        f"  'zh-cn': {indent(zh)},\n"
        f'}});'
    )
    open(path, 'w', encoding='utf-8').write(new + rest)
    print('converted', varname, 'in', path)


if __name__ == '__main__':
    main()
