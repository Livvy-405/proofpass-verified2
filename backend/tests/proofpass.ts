import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Proofpass } from "../target/types/proofpass";
import { expect } from "chai";
import * as crypto from "crypto";

describe("proofpass", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.Proofpass as Program<Proofpass>;
  const provider = anchor.getProvider();

  it("Is initialized!", async () => {
    const tx = await program.methods.initialize().rpc();
    console.log("Your transaction signature", tx);
  });

  it("Issues a credential", async () => {
    const issuer = (provider as anchor.AnchorProvider).wallet;
    const studentWallet = anchor.web3.Keypair.generate();
    
    const credentialHash = crypto.randomBytes(32);
    const identityCommitment = crypto.randomBytes(32);
    const storageCid = "QmXoypizjUm3WknqceD2qycK6N3HqC47he99h2r27vR76i";

    const [credentialPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        issuer.publicKey.toBuffer(),
        studentWallet.publicKey.toBuffer(),
        credentialHash,
      ],
      program.programId
    );

    await program.methods
      .issueCredential(
        Array.from(credentialHash),
        Array.from(identityCommitment),
        storageCid
      )
      .accounts({
        issuer: issuer.publicKey,
        funder: issuer.publicKey,
        studentWallet: studentWallet.publicKey,
        credential: credentialPda,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const credentialAccount = await program.account.credentialAccount.fetch(credentialPda);

    expect(credentialAccount.issuer.toBase58()).to.equal(issuer.publicKey.toBase58());
    expect(credentialAccount.studentWallet.toBase58()).to.equal(studentWallet.publicKey.toBase58());
    expect(Buffer.from(credentialAccount.credentialHash)).to.deep.equal(credentialHash);
    expect(Buffer.from(credentialAccount.identityCommitment)).to.deep.equal(identityCommitment);
    expect(credentialAccount.storageCid).to.equal(storageCid);
    expect(credentialAccount.isRevoked).to.be.false;
  });
});
