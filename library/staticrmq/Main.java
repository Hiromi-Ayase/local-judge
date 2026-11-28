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

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), q = in.nextInt();
        int[] tree = new int[2 * n];
        for (int i = n; i < 2 * n; i++) tree[i] = in.nextInt();
        for (int i = n - 1; i > 0; i--) tree[i] = Math.min(tree[2 * i], tree[2 * i + 1]);
        while (q-- > 0) {
            int l = in.nextInt() + n, r = in.nextInt() + n, best = Integer.MAX_VALUE;
            while (l < r) {
                if ((l & 1) != 0)
                    best = Math.min(best, tree[l++]);
                if ((r & 1) != 0)
                    best = Math.min(best, tree[--r]);
                l /= 2;
                r /= 2;
            }
            out.append(best).append('\n');
        }
        System.out.print(out.toString());
    }
}
