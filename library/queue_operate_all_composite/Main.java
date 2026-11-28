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

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int q = in.nextInt();
        long[] backA = new long[q], backB = new long[q], frontA = new long[q], frontB = new long[q];
        int front = 0, back = 0;
        long a = 1, b = 0;
        while (q-- > 0) {
            int type = in.nextInt();
            if (type == 0) {
                long c = in.nextLong(), d = in.nextLong();
                backA[back] = c;
                backB[back++] = d;
                a = c * a % MOD;
                b = (c * b + d) % MOD;
            } else if (type == 1) {
                // 後半を反転しながら、先頭からの合成を積み直す。
                if (front == 0) {
                    a = 1;
                    b = 0;
                    while (back > 0) {
                        --back;
                        b = (a * backB[back] + b) % MOD;
                        a = a * backA[back] % MOD;
                        frontA[front] = a;
                        frontB[front++] = b;
                    }
                    a = 1;
                    b = 0;
                }
                front--;
            } else {
                long x = in.nextLong();
                if (front > 0)
                    x = (frontA[front - 1] * x + frontB[front - 1]) % MOD;
                out.append((a * x + b) % MOD).append('\n');
            }
        }
        System.out.print(out.toString());
    }
}
