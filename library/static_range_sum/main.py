import sys
from itertools import accumulate


def main():
    read = sys.stdin.buffer.readline
    n, q = map(int, read().split())
    values = map(int, read().split())
    # prefix[i] は先頭 i 個の和。prefix[0] = 0 とすると左端も同様に扱える。
    prefix = list(accumulate(values, initial=0))
    answers = []
    for _ in range(q):
        left, right = map(int, read().split())
        answers.append(str(prefix[right] - prefix[left]))
    sys.stdout.write("\n".join(answers))


if __name__ == "__main__":
    main()
