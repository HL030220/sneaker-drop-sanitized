import { Module } from "@medusajs/framework/utils"
import RaffleModuleService from "./service"

export const RAFFLE_MODULE = "raffle"

export default Module(RAFFLE_MODULE, { service: RaffleModuleService })
