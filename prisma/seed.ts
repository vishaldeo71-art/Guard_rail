import { PrismaClient } from "@prisma/client";
const prisma=new PrismaClient();
async function main(){
 const reporter=await prisma.user.upsert({where:{primaryAddress:"0x1111111111111111111111111111111111111111"},update:{},create:{primaryAddress:"0x1111111111111111111111111111111111111111",displayName:"Demo Reporter",email:"reporter@example.test",accountType:"REPORTER",notifyEmail:true}});
 await prisma.linkedWallet.upsert({where:{address:reporter.primaryAddress},update:{},create:{userId:reporter.id,address:reporter.primaryAddress}});
 const partner=await prisma.user.upsert({where:{primaryAddress:"0x2222222222222222222222222222222222222222"},update:{},create:{primaryAddress:"0x2222222222222222222222222222222222222222",displayName:"Demo Partner",email:"partner@example.test",accountType:"PARTNER",orgName:"Example Marketplace",orgWebsite:"https://example.test",orgType:"marketplace",useCase:"Screen listings for suspicious NFTs."}});
 await prisma.linkedWallet.upsert({where:{address:partner.primaryAddress},update:{},create:{userId:partner.id,address:partner.primaryAddress}});
 await prisma.report.upsert({where:{id:"demo-report-1"},update:{},create:{id:"demo-report-1",userId:reporter.id,nftContract:"0x3333333333333333333333333333333333333333",tokenId:"12",txHash:"0x"+"a".repeat(64),status:"VERIFYING"}});
}
main().finally(()=>prisma.$disconnect());
