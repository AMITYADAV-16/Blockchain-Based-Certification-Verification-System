const fs = require('fs');
const path = require('path');
const solc = require('solc');
const { ethers } = require('ethers');

async function main() {
  console.log('Compiling contracts/CertificateVerification.sol (Solidity 0.8.19)...');
  const contractPath = path.resolve(__dirname, '../contracts/CertificateVerification.sol');
  const source = fs.readFileSync(contractPath, 'utf8');

  const input = {
    language: 'Solidity',
    sources: { 'CertificateVerification.sol': { content: source } },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } }
    }
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  if (output.errors) {
    for (const e of output.errors) {
      if (e.severity === 'error') { console.error(e.formattedMessage); process.exit(1); }
      else console.warn(e.formattedMessage);
    }
  }

  const contractFile = output.contracts['CertificateVerification.sol']['CertificateVerification'];
  const bytecode = contractFile.evm.bytecode.object;
  const abi = contractFile.abi;
  console.log('Compiled! Bytecode length:', bytecode.length);

  const provider = new ethers.providers.JsonRpcProvider('http://127.0.0.1:7545');
  const signer = provider.getSigner(0);
  const adminAddress = await signer.getAddress();
  console.log('Admin / Deployer:', adminAddress);

  const factory = new ethers.ContractFactory(abi, bytecode, signer);
  console.log('Deploying...');
  const contract = await factory.deploy();
  await contract.deployed();
  console.log('Contract deployed at:', contract.address);

  // Quick smoke test
  console.log('Smoke test: registering a student...');
  const tx1 = await contract.registerStudent('SMOKE-001', 'Smoke Tester', 'smoke@test.com', '9999999999', 'QA', '2026', 'pass123');
  await tx1.wait();
  console.log('Student registered OK');

  console.log('Smoke test: issuing academic certificate...');
  const certHashBuf = await require('crypto').createHash('sha256').update('SMOKE-001-academic' + Date.now()).digest('hex');
  const certHash = '0x' + certHashBuf;
  const tx2 = await contract.issueCertificate(certHash, 'ACAD-TEST-001', 'SMOKE-001', 'Smoke Tester', 'B.Tech CSE', 'Test University', 2026, '');
  await tx2.wait();
  console.log('Academic certificate issued OK');

  // Update blockchain.ts
  const tsPath = path.resolve(__dirname, '../src/lib/blockchain.ts');
  let ts = fs.readFileSync(tsPath, 'utf8');
  ts = ts.replace(/export const DEFAULT_CONTRACT_ADDRESS = '[^']+';/, `export const DEFAULT_CONTRACT_ADDRESS = '${contract.address}';`);
  ts = ts.replace(/export const ADMIN_WALLET_ADDRESS = '[^']+';/, `export const ADMIN_WALLET_ADDRESS = '${adminAddress}';`);
  fs.writeFileSync(tsPath, ts, 'utf8');

  console.log('\n=== DEPLOYMENT COMPLETE ===');
  console.log('Contract Address:', contract.address);
  console.log('Admin Address   :', adminAddress);
  console.log('Updated src/lib/blockchain.ts');
}

main().catch(err => { console.error('Deployment failed:', err); process.exit(1); });
