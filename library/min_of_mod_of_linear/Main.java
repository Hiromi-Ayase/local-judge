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
    static long minimum(long n, long m, long a, long b) {
        long best = b;
        while (a != 0) {
            if (2 * a > m) {
                b = (b + a * (n - 1)) % m;
                a = m - a;
            }
            best = Math.min(best, b);
            long wraps = (a * (n - 1) + b) / m;
            if (wraps == 0)
                break;
            // 各周回の最初の余りだけに絞ると、法が m から a に縮む。
            long old = m;
            m = a;
            n = wraps;
            b = Math.floorMod(b - old, m);
            a = Math.floorMod(-old, m);
            best = Math.min(best, b);
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int tests = in.nextInt();
        while (tests-- > 0)
            out.append(minimum(in.nextLong(), in.nextLong(), in.nextLong(), in.nextLong()))
                .append('\n');
        System.out.print(out.toString());
    }
}
