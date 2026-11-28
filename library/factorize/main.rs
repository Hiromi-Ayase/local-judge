use std::io::{self, Write};

fn mul(a: u64, b: u64, m: u64) -> u64 {
    (a as u128 * b as u128 % m as u128) as u64
}
fn power(mut a: u64, mut k: u64, m: u64) -> u64 {
    let mut x = 1;
    while k != 0 {
        if k & 1 != 0 {
            x = mul(x, a, m);
        }
        a = mul(a, a, m);
        k >>= 1;
    }
    x
}
fn prime(n: u64) -> bool {
    if n < 2 || n % 2 == 0 {
        return n == 2;
    }
    let s = (n - 1).trailing_zeros();
    let d = (n - 1) >> s;
    'bases: for a in [2, 325, 9375, 28178, 450775, 9780504, 1795265022] {
        if a % n == 0 {
            continue;
        }
        let mut x = power(a % n, d, n);
        if x == 1 || x == n - 1 {
            continue;
        }
        for _ in 1..s {
            x = mul(x, x, n);
            if x == n - 1 {
                continue 'bases;
            }
        }
        return false;
    }
    true
}
fn gcd(mut a: u64, mut b: u64) -> u64 {
    while b != 0 {
        (a, b) = (b, a % b);
    }
    a
}
fn divisor(n: u64) -> u64 {
    if n % 2 == 0 {
        return 2;
    }
    for c in 1.. {
        let step = |x: u64| (mul(x, x, n) + c) % n;
        let (mut slow, mut fast) = (2, 2);
        loop {
            slow = step(slow);
            fast = step(step(fast));
            let g = gcd(slow.abs_diff(fast), n);
            if g == n {
                break;
            }
            if g > 1 {
                return g;
            }
        }
    }
    unreachable!()
}
fn factor(n: u64, out: &mut Vec<u64>) {
    if n == 1 {
        return;
    }
    if prime(n) {
        out.push(n);
        return;
    }
    let d = divisor(n);
    factor(d, out);
    factor(n / d, out);
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    for _ in 0..next() {
        let mut answer = Vec::new();
        factor(next() as u64, &mut answer);
        answer.sort_unstable();
        write!(out, "{}", answer.len()).unwrap();
        for p in answer {
            write!(out, " {p}").unwrap();
        }
        writeln!(out).unwrap();
    }
}
