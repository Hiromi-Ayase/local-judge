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
    static long[] everyOther(long[] a, int parity) {
        long[] r = new long[(a.length + 1 - parity) / 2];
        for (int i = 0; i < r.length; i++) r[i] = a[2 * i + parity];
        return r;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        int d = in.nextInt();
        long k = in.nextLong();
        long[] a = new long[d], q = new long[d + 1];
        q[0] = 1;
        for (int i = 0; i < d; i++) a[i] = in.nextInt();
        for (int i = 1; i <= d; i++) q[i] = (MOD - in.nextInt()) % MOD;
        if (k < d) {
            System.out.println(a[(int) k]);
            return;
        }
        long[] p = Arrays.copyOf(convolution(a, q), d);
        while (k > 0) {
            long[] reflected = q.clone();
            for (int i = 1; i < reflected.length; i += 2) reflected[i] = (MOD - reflected[i]) % MOD;
            // Q(x)Q(-x) は偶数次だけ。分子では k と同じ偶奇の係数を残す。
            p = everyOther(convolution(p, reflected), (int) (k & 1));
            q = everyOther(convolution(q, reflected), 0);
            k /= 2;
        }
        System.out.println(p[0] * power(q[0], MOD - 2) % MOD);
    }
}
