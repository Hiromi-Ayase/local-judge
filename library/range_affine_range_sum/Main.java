import java.io.*;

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
    static final int MOD = 998244353;
    static int[] sum, mul, add;
    static void apply(int i, int len, long a, long b) {
        sum[i] = (int) ((a * sum[i] + b * len) % MOD);
        if (i < mul.length) {
            mul[i] = (int) (a * mul[i] % MOD);
            add[i] = (int) ((a * add[i] + b) % MOD);
        }
    }
    // a が -1 のときは取得。それ以外では区間に x -> a*x+b を適用する。
    static long visit(int i, int lo, int hi, int l, int r, long a, long b) {
        if (r <= lo || hi <= l)
            return 0;
        if (l <= lo && hi <= r) {
            if (a >= 0)
                apply(i, hi - lo, a, b);
            return sum[i];
        }
        int mid = (lo + hi) / 2;
        if (mul[i] != 1 || add[i] != 0) {
            apply(2 * i, mid - lo, mul[i], add[i]);
            apply(2 * i + 1, hi - mid, mul[i], add[i]);
            mul[i] = 1;
            add[i] = 0;
        }
        long v = visit(2 * i, lo, mid, l, r, a, b) + visit(2 * i + 1, mid, hi, l, r, a, b);
        sum[i] = (sum[2 * i] + sum[2 * i + 1]) % MOD;
        return v % MOD;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        int n = in.nextInt(), q = in.nextInt(), size = 1;
        StringBuilder out = new StringBuilder(10 * q);
        while (size < n) size *= 2;
        sum = new int[size * 2];
        mul = new int[size];
        add = new int[size];
        java.util.Arrays.fill(mul, 1);
        for (int i = 0; i < n; i++) sum[size + i] = in.nextInt();
        for (int i = size - 1; i > 0; i--) sum[i] = (sum[2 * i] + sum[2 * i + 1]) % MOD;
        while (q-- > 0) {
            int type = in.nextInt(), l = in.nextInt(), r = in.nextInt();
            if (type == 0)
                visit(1, 0, size, l, r, in.nextInt(), in.nextInt());
            else
                out.append(visit(1, 0, size, l, r, -1, 0)).append('\n');
        }
        System.out.print(out.toString());
    }
}
