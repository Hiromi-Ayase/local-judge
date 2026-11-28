use std::io;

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
    let d = next() as usize;
    let mut k = next();
    let a: Vec<_> = (0..d).map(|_| next()).collect();
    let mut q = vec![1];
    q.extend((0..d).map(|_| (MOD - next()) % MOD));
    if k < d as i64 {
        println!("{}", a[k as usize]);
        return;
    }
    let mut p = convolution(&a, &q);
    p.truncate(d);
    while k > 0 {
        let mut reflected = q.clone();
        for x in reflected.iter_mut().skip(1).step_by(2) {
            *x = (MOD - *x) % MOD;
        }
        // Q(x)Q(-x) は偶数次だけ。分子では k と同じ偶奇の項を残す。
        p = convolution(&p, &reflected)
            .into_iter()
            .skip((k % 2) as usize)
            .step_by(2)
            .collect();
        q = convolution(&q, &reflected).into_iter().step_by(2).collect();
        k /= 2;
    }
    println!("{}", p[0] * power(q[0], MOD - 2) % MOD);
}
