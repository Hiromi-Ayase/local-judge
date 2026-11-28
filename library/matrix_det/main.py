import sys

MOD = 998244353


def main():
    values = iter(map(int, sys.stdin.buffer.read().split()))
    n = next(values)
    # 行を一つの整数に詰めると、行の定数倍と加算をまとめて実行できる。
    # 各桁には高々 n 回、MOD² 未満の値を足す。幅を確保して繰り上がりを防ぐ。
    width = ((n * MOD**2 + MOD).bit_length() + 7) // 8
    bits = 8 * width
    mask = (1 << bits) - 1
    rows = [
        int.from_bytes(
            b"".join(next(values).to_bytes(width, "little") for _ in range(n)), "little"
        )
        for _ in range(n)
    ]
    det = 1
    for j in range(n):
        pivot = next((i for i in range(j, n) if (rows[i] & mask) % MOD), None)
        if pivot is None:
            print(0)
            return
        if pivot != j:
            rows[pivot], rows[j] = rows[j], rows[pivot]
            det = -det
        value = (rows[j] & mask) % MOD
        det = det * value % MOD
        inv = pow(value, -1, MOD)
        # ピボット行だけを正規化し、残りの行から先頭列を消す。
        raw = (rows[j] >> bits).to_bytes((n - j - 1) * width, "little")
        normalized = b"".join(
            (int.from_bytes(raw[k : k + width], "little") * inv % MOD).to_bytes(
                width, "little"
            )
            for k in range(0, len(raw), width)
        )
        tail = int.from_bytes(normalized, "little")
        for i in range(j + 1, n):
            row = rows[i]
            rows[i] = (row >> bits) + (-(row & mask) % MOD) * tail
    print(det)


main()
