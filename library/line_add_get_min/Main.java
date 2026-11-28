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
    static long[] xs, slope, intercept;
    static void insert(long a, long b, int size) {
        int i = 1, l = 0, r = size;
        while (l < r) {
            int mid = (l + r) / 2;
            // 中央で勝つ直線を残し、もう一方が改善できる側だけへ進む。
            if (a * xs[mid] + b < slope[i] * xs[mid] + intercept[i]) {
                long c = slope[i], d = intercept[i];
                slope[i] = a;
                intercept[i] = b;
                a = c;
                b = d;
            }
            if (a * xs[l] + b < slope[i] * xs[l] + intercept[i]) {
                r = mid;
                i *= 2;
            } else if (a * xs[r - 1] + b < slope[i] * xs[r - 1] + intercept[i]) {
                l = mid;
                i = 2 * i + 1;
            } else
                break;
        }
    }
    static long minimum(long x, int size) {
        long best = Long.MAX_VALUE;
        int i = 1, l = 0, r = size;
        while (true) {
            best = Math.min(best, slope[i] * x + intercept[i]);
            if (r - l == 1)
                return best;
            int mid = (l + r) / 2;
            if (x < xs[mid]) {
                i *= 2;
                r = mid;
            } else {
                i = 2 * i + 1;
                l = mid;
            }
        }
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), q = in.nextInt();
        int total = n + q;
        long[] a = new long[total], b = new long[total];
        boolean[] get = new boolean[total];
        xs = new long[q];
        int count = 0;
        for (int i = 0; i < total; i++) {
            get[i] = i >= n && in.nextInt() == 1;
            a[i] = in.nextLong();
            if (get[i])
                xs[count++] = a[i];
            else
                b[i] = in.nextLong();
        }
        if (count == 0)
            return;
        Arrays.sort(xs, 0, count);
        int size = 1;
        for (int i = 1; i < count; i++)
            if (xs[i] != xs[size - 1])
                xs[size++] = xs[i];
        slope = new long[4 * size];
        intercept = new long[4 * size];
        Arrays.fill(intercept, Long.MAX_VALUE);
        for (int i = 0; i < total; i++) {
            if (get[i])
                out.append(minimum(a[i], size)).append('\n');
            else
                insert(a[i], b[i], size);
        }
        System.out.print(out.toString());
    }
}
