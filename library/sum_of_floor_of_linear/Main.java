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
    static long floorSum(long n, long m, long a, long b) {
        long total = 0;
        while (true) {
            total += n * (n - 1) / 2 * (a / m) + n * (b / m);
            a %= m;
            b %= m;
            long y = a * n + b;
            if (y < m)
                return total;
            n = y / m;
            b = y % m;
            long swap = a;
            a = m;
            m = swap;
        }
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int tests = in.nextInt();
        while (tests-- > 0)
            out.append(floorSum(in.nextLong(), in.nextLong(), in.nextLong(), in.nextLong()))
                .append('\n');
        System.out.print(out.toString());
    }
}
