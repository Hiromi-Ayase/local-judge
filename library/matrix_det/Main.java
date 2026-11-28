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

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        int n = in.nextInt();
        long[][] a = new long[n][n];
        for (long[] row : a)
            for (int j = 0; j < n; j++) row[j] = in.nextInt();
        long det = 1;
        for (int j = 0; j < n; j++) {
            int p = j;
            while (p < n && a[p][j] == 0) p++;
            if (p == n) {
                det = 0;
                break;
            }
            if (p != j) {
                long[] temp = a[p];
                a[p] = a[j];
                a[j] = temp;
                det = MOD - det;
            }
            det = det * a[j][j] % MOD;
            long inv = power(a[j][j], MOD - 2);
            for (int i = j + 1; i < n; i++) {
                long factor = (MOD - a[i][j]) * inv % MOD;
                for (int k = j + 1; k < n; k++) a[i][k] = (a[i][k] + factor * a[j][k]) % MOD;
            }
        }
        System.out.println(det);
    }
}
