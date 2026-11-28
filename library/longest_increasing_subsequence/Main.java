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
        int n = in.nextInt(), length = 0;
        int[] tails = new int[n], last = new int[n], previous = new int[n];
        for (int i = 0; i < n; i++) {
            int x = in.nextInt(), l = 0, r = length;
            while (l < r) {
                int m = (l + r) / 2;
                if (tails[m] < x)
                    l = m + 1;
                else
                    r = m;
            }
            if (l == length)
                length++;
            previous[i] = l == 0 ? -1 : last[l - 1];
            tails[l] = x;
            last[l] = i;
        }
        int[] answer = new int[length];
        int v = last[length - 1];
        for (int i = length - 1; i >= 0; i--) {
            answer[i] = v;
            v = previous[v];
        }
        out.append(length).append('\n');
        for (int x : answer) out.append(x).append(' ');
        out.append('\n');
        System.out.print(out.toString());
    }
}
