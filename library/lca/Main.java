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

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), q = in.nextInt();
        int[] parent = new int[n], size = new int[n], heavy = new int[n], head = new int[n];
        Arrays.fill(size, 1);
        Arrays.fill(heavy, -1);
        for (int i = 1; i < n; i++) parent[i] = in.nextInt();
        for (int v = n - 1; v > 0; v--) {
            int p = parent[v];
            size[p] += size[v];
            if (heavy[p] < 0 || size[v] > size[heavy[p]])
                heavy[p] = v;
        }
        for (int v = 1; v < n; v++) {
            int p = parent[v];
            head[v] = (heavy[p] == v ? head[p] : v);
        }
        // 親の番号は子より小さい。別々の連鎖にいる間は頭の番号が大きい方を上げる。
        while (q-- > 0) {
            int u = in.nextInt(), v = in.nextInt();
            while (head[u] != head[v]) {
                if (head[u] > head[v])
                    u = parent[head[u]];
                else
                    v = parent[head[v]];
            }
            out.append(Math.min(u, v)).append('\n');
        }
        System.out.print(out.toString());
    }
}
