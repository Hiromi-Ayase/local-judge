use std::io::{self, Write};

const MOD: i64 = 998244353;
fn power(mut x: i64, mut e: i64) -> i64 {
    let mut y = 1;
    while e > 0 {
        if e & 1 == 1 {
            y = y * x % MOD;
        }
        x = x * x % MOD;
        e /= 2;
    }
    y
}

// 各段で隣り合う二つの短い変換を、一つの長い変換にまとめる。
fn transform(a: &mut [i64], inverse: bool) {
    let n = a.len();
    let mut j = 0;
    for i in 1..n {
        let mut bit = n / 2;
        while j & bit != 0 {
            j ^= bit;
            bit /= 2;
        }
        j ^= bit;
        if i < j {
            a.swap(i, j);
        }
    }
    let mut width = 2;
    while width <= n {
        let mut root = power(3, (MOD - 1) / width as i64);
        if inverse {
            root = power(root, MOD - 2);
        }
        for block in a.chunks_exact_mut(width) {
            let (left, right) = block.split_at_mut(width / 2);
            let mut w = 1;
            for (x, y) in left.iter_mut().zip(right) {
                let u = *x;
                let v = *y * w % MOD;
                *x = (u + v) % MOD;
                *y = (u + MOD - v) % MOD;
                w = w * root % MOD;
            }
        }
        width *= 2;
    }
    if inverse {
        let scale = power(n as i64, MOD - 2);
        for x in a {
            *x = *x * scale % MOD;
        }
    }
}
fn convolution(a: &[i64], b: &[i64]) -> Vec<i64> {
    let count = a.len() + b.len() - 1;
    let size = count.next_power_of_two();
    let mut x = a.to_vec();
    let mut y = b.to_vec();
    x.resize(size, 0);
    y.resize(size, 0);
    transform(&mut x, false);
    transform(&mut y, false);
    for (v, w) in x.iter_mut().zip(y) {
        *v = *v * w % MOD;
    }
    transform(&mut x, true);
    x.truncate(count);
    x
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let fact = (1..=n).fold(1, |f, i| f * i as i64 % MOD);
    let mut inv = vec![1; n + 1];
    inv[n] = power(fact, MOD - 2);
    for i in (1..=n).rev() {
        inv[i - 1] = inv[i] * i as i64 % MOD;
    }
    // 包除原理の二つの因子を畳み込む。
    let a: Vec<_> = (0..=n)
        .map(|i| power(i as i64, n as i64) * inv[i] % MOD)
        .collect();
    let b: Vec<_> = (0..=n)
        .map(|i| if i % 2 == 0 { inv[i] } else { MOD - inv[i] })
        .collect();
    let mut answer = convolution(&a, &b);
    answer.truncate(n + 1);
    for x in answer {
        write!(out, "{x} ").unwrap();
    }
    writeln!(out).unwrap();
}
