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
    // 積が long に収まらないときは、二進法で剰余の加算に分ける。
    // mod は 10^18 以下なので、二つの剰余の和は long に収まる。
    static long mulMod(long a, long b, long mod) {
        if (a == 0 || b <= Long.MAX_VALUE / a)
            return a * b % mod;
        long result = 0;
        while (b > 0) {
            if ((b & 1) != 0) {
                result += a;
                if (result >= mod)
                    result -= mod;
            }
            a += a;
            if (a >= mod)
                a -= mod;
            b >>= 1;
        }
        return result;
    }

    static long power(long a, long k, long mod) {
        long result = 1;
        while (k > 0) {
            if ((k & 1) != 0)
                result = mulMod(result, a, mod);
            a = mulMod(a, a, mod);
            k >>= 1;
        }
        return result;
    }

    static boolean prime(long n) {
        if (n < 2 || n % 2 == 0)
            return n == 2;
        int s = Long.numberOfTrailingZeros(n - 1);
        long d = (n - 1) >> s;
        for (long base : new long[] {2, 325, 9375, 28178, 450775, 9780504, 1795265022}) {
            if (base % n == 0)
                continue;
            long x = power(base % n, d, n);
            if (x == 1 || x == n - 1)
                continue;
            for (int i = 1; i < s && x != n - 1; i++)
                x = mulMod(x, x, n);
            if (x != n - 1)
                return false;
        }
        return true;
    }

    static long gcd(long a, long b) {
        while (b != 0) {
            long r = a % b;
            a = b;
            b = r;
        }
        return a;
    }

    static long divisor(long n) {
        if (n % 2 == 0)
            return 2;
        for (long c = 1; ; c++) {
            long x = 2, y = 2, g = 1;
            while (g == 1) {
                x = (mulMod(x, x, n) + c) % n;
                y = (mulMod(y, y, n) + c) % n;
                y = (mulMod(y, y, n) + c) % n;
                g = gcd(Math.abs(x - y), n);
            }
            if (g != n)
                return g;
        }
    }

    static void factor(long n, List<Long> result) {
        if (n == 1)
            return;
        if (prime(n)) {
            result.add(n);
            return;
        }
        long d = divisor(n);
        factor(d, result);
        factor(n / d, result);
    }

    public static void main(String[] args) throws IOException {
        Input in = new Input();
        StringBuilder out = new StringBuilder();
        int tests = in.nextInt();
        while (tests-- > 0) {
            ArrayList<Long> answer = new ArrayList<>();
            factor(in.nextLong(), answer);
            Collections.sort(answer);
            out.append(answer.size());
            for (long p : answer) out.append(' ').append(p);
            out.append('\n');
        }
        System.out.print(out.toString());
    }
}
