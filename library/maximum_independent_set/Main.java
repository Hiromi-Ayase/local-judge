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
    static long best;
    static long[] neighbors;
    // 残りを全て選んでも記録に届かない枝は探索しない。
    static void search(long available, long chosen) {
        if (Long.bitCount(available) + Long.bitCount(chosen) <= Long.bitCount(best))
            return;
        if (available == 0) {
            best = chosen;
            return;
        }
        long bit = Long.lowestOneBit(available), rest = available ^ bit;
        int v = Long.numberOfTrailingZeros(bit);
        search(rest & ~neighbors[v], chosen | bit);
        if ((rest & neighbors[v]) != 0)
            search(rest, chosen);
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), m = in.nextInt();
        neighbors = new long[n];
        while (m-- > 0) {
            int u = in.nextInt(), v = in.nextInt();
            neighbors[u] |= 1L << v;
            neighbors[v] |= 1L << u;
        }
        search((1L << n) - 1, 0);
        out.append(Long.bitCount(best)).append('\n');
        for (int v = 0; v < n; v++)
            if ((best & (1L << v)) != 0)
                out.append(v).append(' ');
        out.append('\n');
        System.out.print(out.toString());
    }
}
