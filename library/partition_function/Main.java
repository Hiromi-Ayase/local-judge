import java.io.*;
import java.util.Arrays;
public class Main {
    static class Input {
        final byte[] bytes;
        int pos;
        Input() throws IOException {
            bytes = System.in.readAllBytes();
        }
        long nextLong() {
            while (bytes[pos] <= ' ') pos++;
            boolean negative = bytes[pos] == '-';
            if (negative)
                pos++;
            long value = 0;
            while (pos < bytes.length && bytes[pos] > ' ') value = 10 * value + bytes[pos++] - '0';
            return negative ? -value : value;
        }
        int nextInt() {
            return (int) nextLong();
        }
    }
    static final long MOD = 998244353L;
    static long power(long a, long k) {
        long result = 1;
        while (k > 0) {
            if ((k & 1) != 0)
                result = result * a % MOD;
            a = a * a % MOD;
            k >>= 1;
        }
        return result;
    }

    // 幅を倍にしながら、隣り合う二つの短い変換をまとめる。
    static void transform(long[] a, boolean inverse) {
        int n = a.length;
        for (int i = 1, j = 0; i < n; i++) {
            int bit = n / 2;
            while ((j & bit) != 0) {
                j ^= bit;
                bit /= 2;
            }
            j ^= bit;
            if (i < j) {
                long swap = a[i];
                a[i] = a[j];
                a[j] = swap;
            }
        }
        for (int width = 2; width <= n; width *= 2) {
            long root = power(3, (MOD - 1) / width);
            if (inverse)
                root = power(root, MOD - 2);
            for (int start = 0; start < n; start += width) {
                long w = 1;
                for (int k = 0; k < width / 2; k++) {
                    int i = start + k, j = i + width / 2;
                    long u = a[i], v = a[j] * w % MOD;
                    a[i] = (u + v) % MOD;
                    a[j] = (u + MOD - v) % MOD;
                    w = w * root % MOD;
                }
            }
        }
        if (inverse) {
            long scale = power(n, MOD - 2);
            for (int i = 0; i < n; i++) a[i] = a[i] * scale % MOD;
        }
    }
    static long[] convolution(long[] a, long[] b) {
        int count = a.length + b.length - 1, size = 1;
        while (size < count) size *= 2;
        long[] x = Arrays.copyOf(a, size), y = Arrays.copyOf(b, size);
        transform(x, false);
        transform(y, false);
        for (int i = 0; i < size; i++) x[i] = x[i] * y[i] % MOD;
        transform(x, true);
        return Arrays.copyOf(x, count);
    }

    static long[] inverse(long[] f) {
        long[] g = {power(f[0], MOD - 2)};
        while (g.length < f.length) {
            int m = Math.min(2 * g.length, f.length);
            long[] error = Arrays.copyOf(convolution(Arrays.copyOf(f, m), g), m);
            for (int i = 0; i < m; i++) error[i] = (MOD - error[i]) % MOD;
            error[0] = (error[0] + 2) % MOD;
            // g (2 - f g) で正しい係数の数を倍にする。
            g = Arrays.copyOf(convolution(g, error), m);
        }
        return g;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt();
        long[] f = new long[n + 1];
        f[0] = 1;
        // 分割数の母関数の分母を五角数定理で作る。
        for (int k = 1; k * (3 * k - 1) / 2 <= n; k++) {
            int left = k * (3 * k - 1) / 2;
            long sign = k % 2 == 0 ? 1 : MOD - 1;
            f[left] = sign;
            if (left + k <= n)
                f[left + k] = sign;
        }
        long[] answer = inverse(f);
        for (long x : answer) out.append(x).append(' ');
        out.append('\n');
        System.out.print(out.toString());
    }
}
