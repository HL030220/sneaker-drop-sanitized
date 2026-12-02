import { MedusaService } from "@medusajs/framework/utils"
import DropReminder from "./models/drop-reminder"
import RaffleCampaign from "./models/raffle-campaign"
import RaffleEntry from "./models/raffle-entry"

export type RaffleCampaignWindow = {
  status: "UPCOMING" | "OPEN" | "DRAWING" | "COMPLETED"
  starts_at: Date
  ends_at: Date
}

export default class RaffleModuleService extends MedusaService({
  RaffleCampaign,
  RaffleEntry,
  DropReminder,
}) {
  // 此方法用于判断活动时间窗，报名写入由工作流和数据库约束保护。
  isCampaignOpen(campaign: RaffleCampaignWindow, now = new Date()): boolean {
    return campaign.status === "OPEN"
      && campaign.starts_at <= now
      && now <= campaign.ends_at
  }
}
