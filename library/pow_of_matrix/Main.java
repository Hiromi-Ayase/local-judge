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
    static final long MOD = 998244353L;
    static long[][] multiply(long[][] a, long[][] b) {
        int n = a.length;
        long[][] c = new long[n][n];
        for (int i = 0; i < n; i++)
            for (int k = 0; k < n; k++) {
                long x = a[i][k];
                if (x == 0)
                    continue;
                for (int j = 0; j < n; j++) c[i][j] = (c[i][j] + x * b[k][j]) % MOD;
            }
        return c;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt();
        long k = in.nextLong();
        long[][] a = new long[n][n], answer = new long[n][n];
        for (int i = 0; i < n; i++) {
            answer[i][i] = 1;
            for (int j = 0; j < n; j++) a[i][j] = in.nextInt();
        }
        while (k > 0) {
            if ((k & 1) != 0)
                answer = multiply(answer, a);
            k >>= 1;
            if (k != 0)
                a = multiply(a, a);
        }
        for (long[] row : answer) {
            for (long x : row) out.append(x).append(' ');
            out.append('\n');
        }
        System.out.print(out.toString());
    }
}
