import sys


def main():
    values = iter(map(int, sys.stdin.buffer.read().split()))
    n, q = next(values), next(values)
    a = [next(values) for _ in range(n)]
    width = 16
    prefix, suffix = a.copy(), a.copy()
    blocks = []
    for start in range(0, n, width):
        end = min(start + width, n)
        for i in range(start + 1, end):
            prefix[i] = min(prefix[i - 1], a[i])
        for i in range(end - 2, start - 1, -1):
            suffix[i] = min(suffix[i + 1], a[i])
        blocks.append(prefix[end - 1])

    # 両端のブロックは累積最小、間の完全なブロックは Sparse Table で調べる。
    table = [blocks]
    half = 1
    while half * 2 <= len(blocks):
        prev = table[-1]
        table.append(list(map(min, prev, prev[half:])))
        half *= 2
    answers = []
    for _ in range(q):
        l, r = next(values), next(values) - 1
        left, right = l // width, r // width
        if left == right:
            answer = min(a[l : r + 1])
        else:
            answer = min(suffix[l], prefix[r])
            count = right - left - 1
            if count:
                k = count.bit_length() - 1
                row = table[k]
                answer = min(answer, row[left + 1], row[right - (1 << k)])
        answers.append(str(answer))
    sys.stdout.write("\n".join(answers))


main()
