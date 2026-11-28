import java.io.*;
import java.util.HashMap;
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
        int n = in.nextInt();
        long total = 1;
        HashMap<Integer, Long> ending = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int x = in.nextInt();
            Long before = ending.put(x, total);
            total = (2 * total + MOD - (before == null ? 0 : before)) % MOD;
        }
        System.out.println((total + MOD - 1) % MOD);
    }
}
