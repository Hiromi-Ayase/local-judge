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
    static int root(int[] parent, int v) {
        if (parent[v] < 0)
            return v;
        return parent[v] = root(parent, parent[v]);
    }
    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), m = in.nextInt();
        int[] u = new int[m], v = new int[m], parent = new int[n];
        Arrays.fill(parent, -1);
        long[] edges = new long[m];
        for (int i = 0; i < m; i++) {
            u[i] = in.nextInt();
            v[i] = in.nextInt();
            edges[i] = (in.nextLong() << 32) | i;
        }
        Arrays.sort(edges);
        long total = 0;
        StringBuilder chosen = new StringBuilder();
        for (long e : edges) {
            int id = (int) e, a = root(parent, u[id]), b = root(parent, v[id]);
            if (a == b)
                continue;
            if (parent[a] > parent[b]) {
                int temp = a;
                a = b;
                b = temp;
            }
            parent[a] += parent[b];
            parent[b] = a;
            total += e >> 32;
            chosen.append(id).append(' ');
        }
        out.append(total).append('\n').append(chosen).append('\n');
        System.out.print(out.toString());
    }
}
