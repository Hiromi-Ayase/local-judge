import java.io.*;
import java.util.*;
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
    static class State implements Comparable<State> {
        int vertex;
        long distance;
        State(int v, long d) {
            vertex = v;
            distance = d;
        }
        public int compareTo(State s) {
            return Long.compare(distance, s.distance);
        }
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int n = in.nextInt(), m = in.nextInt(), s = in.nextInt(), t = in.nextInt();
        int[] head = new int[n], to = new int[m], weight = new int[m], nextEdge = new int[m];
        Arrays.fill(head, -1);
        for (int i = 0; i < m; i++) {
            int u = in.nextInt();
            to[i] = in.nextInt();
            weight[i] = in.nextInt();
            nextEdge[i] = head[u];
            head[u] = i;
        }
        int[] parent = new int[n];
        long[] dist = new long[n];
        Arrays.fill(dist, Long.MAX_VALUE);
        dist[s] = 0;
        PriorityQueue<State> queue = new PriorityQueue<>();
        queue.add(new State(s, 0));
        while (!queue.isEmpty()) {
            State cur = queue.remove();
            int u = cur.vertex;
            if (cur.distance != dist[u])
                continue;
            if (u == t)
                break;
            for (int e = head[u]; e != -1; e = nextEdge[e]) {
                int v = to[e];
                long d = cur.distance + weight[e];
                if (d < dist[v]) {
                    dist[v] = d;
                    parent[v] = u;
                    queue.add(new State(v, d));
                }
            }
        }
        if (dist[t] == Long.MAX_VALUE) {
            System.out.println(-1);
            return;
        }
        int[] path = new int[n];
        int len = 0;
        for (int v = t; v != s; v = parent[v]) path[len++] = v;
        out.append(dist[t]).append(' ').append(len).append('\n');
        for (int i = len - 1; i >= 0; i--) {
            int v = path[i];
            out.append(parent[v]).append(' ').append(v).append('\n');
        }
        System.out.print(out.toString());
    }
}
