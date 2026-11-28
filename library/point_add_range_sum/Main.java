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
    // tree[i] は i で終わる長さ i & -i の区間の和。
    static long prefix(long[] tree, int i) {
        long result = 0;
        while (i > 0) {
            result += tree[i];
            i -= i & -i;
        }
        return result;
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), q = in.nextInt();
        long[] tree = new long[n + 1];
        for (int i = 1; i <= n; i++) {
            tree[i] += in.nextLong();
            int p = i + (i & -i);
            if (p <= n)
                tree[p] += tree[i];
        }
        while (q-- > 0) {
            int type = in.nextInt(), a = in.nextInt(), b = in.nextInt();
            if (type == 0) {
                for (int i = a + 1; i <= n; i += i & -i) tree[i] += b;
            } else
                out.append(prefix(tree, b) - prefix(tree, a)).append('\n');
        }
        System.out.print(out.toString());
    }
}
