import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

MOD = 998244353
# 後半は追加順に合成し、前半には先頭から末尾までの合成を積む。
front = []
back = []
a, b = 1, 0
answers = []
for _ in range(next(values)):
    kind = next(values)
    if kind == 0:
        c, d = next(values), next(values)
        back.append((c, d))
        a, b = c * a % MOD, (c * b + d) % MOD
    elif kind == 1:
        if not front:
            a, b = 1, 0
            while back:
                c, d = back.pop()
                a, b = a * c % MOD, (a * d + b) % MOD
                front.append((a, b))
            a, b = 1, 0
        front.pop()
    else:
        x = next(values)
        if front:
            c, d = front[-1]
            x = (c * x + d) % MOD
        answers.append(str((a * x + b) % MOD))
sys.stdout.write("\n".join(answers))
