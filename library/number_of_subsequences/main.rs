use std::collections::HashMap;
use std::io;
const MOD: i64 = 998244353;

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let n = next();
    let mut ending = HashMap::new();
    let mut total = 1;
    for _ in 0..n {
        let old = ending.insert(next(), total).unwrap_or(0);
        total = (2 * total + MOD - old) % MOD;
    }
    println!("{}", (total + MOD - 1) % MOD);
}
