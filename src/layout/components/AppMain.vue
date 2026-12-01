<template>
  <section class="app-main">
    <!-- 消息提醒：主内容区内 local-modal（与到货验收页策略一致） -->
    <transition name="wh-modal-fade">
      <div
        v-if="warehouseReminderVisible"
        class="wh-reminder-local-mask"
        @click.self="closeWarehouseReminder"
      >
          <div class="wh-reminder-local-content">
            <div class="wh-reminder-modal-header">
              <div class="wh-reminder-modal-title">消息提醒</div>
              <el-button size="small" class="wh-reminder-close-btn" @click="closeWarehouseReminder">关闭</el-button>
            </div>
            <div class="wh-reminder-modal-body">
              <div class="wh-reminder-body-layout">
                <aside class="wh-reminder-aside">
                  <nav class="wh-reminder-side-menu" aria-label="消息提醒分类">
                    <div
                      v-for="m in reminderSideMenus"
                      :key="m.key"
                      :class="['wh-reminder-side-item', { active: messageReminderCategory === m.key }]"
                      role="button"
                      tabindex="0"
                      @click="selectReminderCategory(m.key)"
                      @keyup.enter="selectReminderCategory(m.key)"
                    >
                      {{ m.label }}
                    </div>
                    <div v-if="!reminderSideMenus.length" class="wh-reminder-side-empty">暂无授权的预警菜单</div>
                  </nav>
                </aside>
                <div class="wh-reminder-panel">
                  <div v-if="!reminderSideMenus.length" class="wh-reminder-empty-auth">暂无消息提醒权限，请联系管理员在用户授权中配置</div>
                  <template v-else>
                  <template v-if="messageReminderCategory === 'warehouse'">
                    <nav class="wh-reminder-sub-tabs" aria-label="仓库预警分类">
                      <div
                        v-for="t in warehouseSubTabs"
                        :key="t.key"
                        :class="['wh-reminder-sub-tab', { active: warehouseReminderSubTab === t.key }]"
                        role="button"
                        tabindex="0"
                        @click="selectWarehouseSubTab(t.key)"
                        @keyup.enter="selectWarehouseSubTab(t.key)"
                      >
                        <span>{{ t.label }}</span>
                        <span
                          v-if="warehouseSubTabBadge(t.key)"
                          class="wh-reminder-sub-tab-badge"
                        >{{ warehouseSubTabBadge(t.key) }}</span>
                      </div>
                    </nav>
                    <div
                      v-show="showWarehouseBillBlock"
                      v-loading="warehouseReminderLoading"
                      class="wh-reminder-bill-layout"
                    >
                      <div class="wh-reminder-bill-right">
                        <p v-if="warehouseReminderError" class="wh-reminder-error wh-reminder-error--above-table">{{ warehouseReminderError }}</p>
                        <div v-show="showWarehouseApplyBlock" class="wh-reminder-table-section">
                          <div class="wh-reminder-apply-toolbar">
                            <div class="wh-reminder-detail-section-title">待出库申领单</div>
                            <el-select
                              v-model="applyOutboundStatusFilter"
                              size="small"
                              class="wh-reminder-status-filter"
                              placeholder="状态"
                            >
                              <el-option label="全部" value="all" />
                              <el-option label="未出库" value="pending" />
                              <el-option label="已出库" value="out" />
                            </el-select>
                          </div>
                          <el-table
                            :data="filteredWarehouseApplyRows"
                            border
                            stripe
                            size="small"
                            class="wh-reminder-detail-table"
                            :max-height="reminderBillTableMaxHeight"
                            empty-text="暂无数据"
                          >
                            <el-table-column type="index" label="序号" width="58" align="center" />
                            <el-table-column label="申领单号" prop="applyBillNo" min-width="140" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span
                                  class="wh-reminder-bill-no-link"
                                  :title="'双击打开出库申请'"
                                  @dblclick.prevent="handleDeptApplyBillNoDblClick(scope.row.applyBillNo)"
                                >{{ scope.row.applyBillNo }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="状态" width="92" align="center">
                              <template slot-scope="scope">
                                <el-tag v-if="applyRowOutboundDone(scope.row)" type="success" size="small">已出库</el-tag>
                                <el-tag v-else type="info" size="small">未出库</el-tag>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单时间" min-width="150" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="科室" min-width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ scope.row.departmentName || '—' }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span v-if="scope.row.totalAmount && parseFloat(scope.row.totalAmount) > 0">¥{{ formatReminderMoney(scope.row.totalAmount) }}</span>
                                <span v-else>—</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单人" width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ scope.row.creatorName || '—' }}</span>
                              </template>
                            </el-table-column>
                          </el-table>
                        </div>
                        <div v-show="showWarehousePurchaseBlock" class="wh-reminder-table-section wh-reminder-table-section--purchase">
                          <div class="wh-reminder-apply-toolbar">
                            <div class="wh-reminder-detail-section-title">待审核申购单</div>
                            <el-select
                              v-model="purchaseAuditStatusFilter"
                              size="small"
                              class="wh-reminder-status-filter"
                              placeholder="状态"
                            >
                              <el-option label="全部" value="all" />
                              <el-option label="待审核" value="pending" />
                              <el-option label="已审核" value="audited" />
                            </el-select>
                          </div>
                          <el-table
                            :data="filteredWarehousePurchaseRows"
                            border
                            stripe
                            size="small"
                            class="wh-reminder-detail-table"
                            :max-height="reminderBillTableMaxHeight"
                            empty-text="暂无数据"
                          >
                            <el-table-column type="index" label="序号" width="58" align="center" />
                            <el-table-column label="申购单号" prop="purchaseBillNo" min-width="140" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span
                                  class="wh-reminder-bill-no-link"
                                  :title="'双击打开科室请购审核'"
                                  @dblclick.prevent="handlePurchaseBillNoDblClick(scope.row.purchaseBillNo)"
                                >{{ scope.row.purchaseBillNo }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="状态" width="92" align="center">
                              <template slot-scope="scope">
                                <el-tag v-if="purchaseRowAuditedDone(scope.row)" type="success" size="small">已审核</el-tag>
                                <el-tag v-else type="info" size="small">待审核</el-tag>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单时间" min-width="150" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="科室" min-width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ scope.row.departmentName || '—' }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span v-if="scope.row.totalAmount && parseFloat(scope.row.totalAmount) > 0">¥{{ formatReminderMoney(scope.row.totalAmount) }}</span>
                                <span v-else>—</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单人" width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ scope.row.creatorName || '—' }}</span>
                              </template>
                            </el-table-column>
                          </el-table>
                        </div>
                      </div>
                    </div>
                    <div
                      v-show="showWarehouseInventoryBlock"
                      v-loading="warehouseReminderLoading"
                      class="wh-reminder-near-expiry-wrap"
                    >
                      <p v-if="warehouseReminderError" class="wh-reminder-error wh-reminder-error--above-table">{{ warehouseReminderError }}</p>
                      <div class="wh-reminder-apply-toolbar">
                        <div class="wh-reminder-detail-section-title">库存预警（定数监测：库存低于下限或高于上限）</div>
                      </div>
                      <el-table
                        :data="inventoryAlertRows"
                        border
                        stripe
                        size="small"
                        class="wh-reminder-detail-table wh-reminder-near-expiry-table"
                        :max-height="reminderNearExpiryTableMaxHeight"
                        empty-text="暂无库存预警"
                        @cell-dblclick="handleInventoryAlertCellDblClick"
                      >
                        <el-table-column type="index" label="序号" width="58" align="center" />
                        <el-table-column label="仓库" prop="warehouseName" min-width="100" show-overflow-tooltip />
                        <el-table-column label="产品编码" prop="materialCode" min-width="110">
                          <template slot-scope="scope">
                            <span
                              class="wh-reminder-material-code-link"
                              :title="(scope.row.materialCode || scope.row.material_code || '') + '（双击打开库存预警）'"
                              @dblclick.stop="handleInventoryAlertMaterialCodeDblClick(scope.row)"
                            >{{ scope.row.materialCode || scope.row.material_code || '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="产品名称" prop="materialName" min-width="140" show-overflow-tooltip />
                        <el-table-column label="规格" prop="materialSpeci" min-width="100" show-overflow-tooltip />
                        <el-table-column label="型号" prop="materialModel" min-width="100" show-overflow-tooltip />
                        <el-table-column label="当前库存" prop="currentQty" width="90" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span class="wh-reminder-inventory-qty-warn">{{ formatReminderInt(scope.row.currentQty) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="安全库存" prop="safetyStock" width="90" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span class="wh-reminder-inventory-qty-warn">{{ formatReminderInt(scope.row.safetyStock) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="单价" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.unitPrice != null && scope.row.unitPrice !== ''">¥{{ formatReminderMoney(scope.row.unitPrice) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.totalAmt != null && scope.row.totalAmt !== ''">¥{{ formatReminderMoney(scope.row.totalAmt) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产日期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.produceDate">{{ parseTime(scope.row.produceDate, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="有效期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.expiryDate">{{ parseTime(scope.row.expiryDate, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产厂家" prop="factoryName" min-width="120" show-overflow-tooltip />
                      </el-table>
                    </div>
                    <div
                      v-show="showWarehouseNearExpiryBlock"
                      v-loading="warehouseReminderLoading"
                      class="wh-reminder-near-expiry-wrap"
                    >
                      <p v-if="warehouseReminderError" class="wh-reminder-error wh-reminder-error--above-table">{{ warehouseReminderError }}</p>
                      <div class="wh-reminder-apply-toolbar">
                        <div class="wh-reminder-detail-section-title">近效期库存（有效期距今天在 30 天及以内）</div>
                      </div>
                      <el-table
                        :data="nearExpiryInventoryRows"
                        border
                        stripe
                        size="small"
                        class="wh-reminder-detail-table wh-reminder-near-expiry-table"
                        :max-height="reminderNearExpiryTableMaxHeight"
                        empty-text="暂无近效期库存"
                        @cell-dblclick="handleNearExpiryInventoryCellDblClick"
                      >
                        <el-table-column type="index" label="序号" width="58" align="center" />
                        <!-- 不用 show-overflow-tooltip：tooltip 包裹层会吞掉双击 -->
                        <el-table-column label="产品编码" prop="materialCode" min-width="110">
                          <template slot-scope="scope">
                            <span
                              class="wh-reminder-material-code-link"
                              :title="(scope.row.materialCode || scope.row.material_code || '') + '（双击打开有效期预警表）'"
                              @dblclick.stop="handleNearExpiryMaterialCodeDblClick(scope.row)"
                            >{{ scope.row.materialCode || scope.row.material_code || '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="产品名称" prop="materialName" min-width="140" show-overflow-tooltip />
                        <el-table-column label="规格" prop="materialSpeci" min-width="100" show-overflow-tooltip />
                        <el-table-column label="型号" prop="materialModel" min-width="100" show-overflow-tooltip />
                        <el-table-column label="数量" prop="qty" width="90" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span>{{ scope.row.qty != null ? formatQty(scope.row.qty) : '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="单价" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.unitPrice != null && scope.row.unitPrice !== ''">¥{{ formatReminderMoney(scope.row.unitPrice) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.amt != null && scope.row.amt !== ''">¥{{ formatReminderMoney(scope.row.amt) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="批号" prop="batchNumber" min-width="120" show-overflow-tooltip />
                        <el-table-column label="有效期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.endTime">{{ parseTime(scope.row.endTime, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产日期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.beginTime">{{ parseTime(scope.row.beginTime, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产厂家" prop="factoryName" min-width="120" show-overflow-tooltip />
                      </el-table>
                    </div>
                  </template>
                  <template v-if="messageReminderCategory === 'department'">
                    <nav class="wh-reminder-sub-tabs" aria-label="科室预警分类">
                      <div
                        v-for="t in departmentSubTabs"
                        :key="t.key"
                        :class="['wh-reminder-sub-tab', { active: departmentReminderSubTab === t.key }]"
                        role="button"
                        tabindex="0"
                        @click="selectDepartmentSubTab(t.key)"
                        @keyup.enter="selectDepartmentSubTab(t.key)"
                      >
                        <span>{{ t.label }}</span>
                        <span
                          v-if="departmentSubTabBadge(t.key)"
                          class="wh-reminder-sub-tab-badge"
                        >{{ departmentSubTabBadge(t.key) }}</span>
                      </div>
                    </nav>
                    <div
                      v-show="showDepartmentUnreceivedBlock"
                      v-loading="departmentUnreceivedLoading"
                      class="wh-reminder-panel-inner wh-reminder-bill-layout"
                    >
                      <div class="wh-reminder-bill-right">
                        <p v-if="departmentUnreceivedError" class="wh-reminder-error wh-reminder-error--above-table">{{ departmentUnreceivedError }}</p>
                        <div class="wh-reminder-table-section">
                          <el-tabs v-model="departmentUnreceivedReadTab" type="card" class="wh-reminder-read-tabs">
                            <el-tab-pane name="unread">
                              <span slot="label">
                                未读通知
                                <span
                                  v-if="departmentUnreceivedUnreadRows.length"
                                  class="wh-reminder-sub-tab-badge"
                                >{{ departmentUnreceivedUnreadRows.length }}</span>
                              </span>
                            </el-tab-pane>
                            <el-tab-pane name="read">
                              <span slot="label">
                                已读通知
                                <span
                                  v-if="departmentUnreceivedReadRows.length"
                                  class="wh-reminder-sub-tab-badge"
                                >{{ departmentUnreceivedReadRows.length }}</span>
                              </span>
                            </el-tab-pane>
                          </el-tabs>
                          <el-table
                            :data="departmentUnreceivedDisplayRows"
                            border
                            stripe
                            size="small"
                            class="wh-reminder-detail-table"
                            :max-height="reminderBillTableMaxHeight"
                            :empty-text="departmentUnreceivedReadTab === 'read' ? '暂无已读通知' : '暂无未读通知'"
                          >
                            <el-table-column type="index" label="序号" width="58" align="center" />
                            <el-table-column label="出库单号" prop="billNo" min-width="180" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span
                                  class="wh-reminder-bill-no-link"
                                  :title="'双击打开科室收货确认'"
                                  @dblclick.prevent="handleDepartmentUnreceivedBillNoDblClick(scope.row.billNo)"
                                >{{ scope.row.billNo }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="状态" width="92" align="center">
                              <template slot-scope="scope">
                                <el-tag v-if="scope.row.receiptConfirmStatus == 1" type="success" size="small">已确认</el-tag>
                                <el-tag v-else type="info" size="small">未确认</el-tag>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单时间" min-width="150" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span v-if="scope.row.createTime">{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                                <span v-else>—</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="科室" min-width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ (scope.row.department && scope.row.department.name) || '—' }}</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span v-if="scope.row.totalAmount && parseFloat(scope.row.totalAmount) > 0">¥{{ formatReminderMoney(scope.row.totalAmount) }}</span>
                                <span v-else>—</span>
                              </template>
                            </el-table-column>
                            <el-table-column label="制单人" width="100" show-overflow-tooltip>
                              <template slot-scope="scope">
                                <span>{{ scope.row.createrName || (scope.row.creater && scope.row.creater.nickName) || (scope.row.creater && scope.row.creater.userName) || '—' }}</span>
                              </template>
                            </el-table-column>
                          </el-table>
                        </div>
                      </div>
                    </div>
                    <div
                      v-show="showDepartmentInventoryBlock"
                      v-loading="departmentInventoryLoading"
                      class="wh-reminder-near-expiry-wrap wh-reminder-near-expiry-wrap--full"
                    >
                      <div class="wh-reminder-apply-toolbar">
                        <div class="wh-reminder-detail-section-title">科室库存预警（库存低于下限或高于上限）</div>
                      </div>
                      <el-table
                        :data="departmentInventoryRows"
                        border
                        stripe
                        size="small"
                        class="wh-reminder-detail-table wh-reminder-near-expiry-table"
                        :max-height="reminderNearExpiryTableMaxHeight"
                        empty-text="暂无科室库存预警"
                      >
                        <el-table-column type="index" label="序号" width="58" align="center" />
                        <el-table-column label="科室名称" prop="departmentName" min-width="100" show-overflow-tooltip />
                        <el-table-column label="产品编码" prop="materialCode" min-width="110">
                          <template slot-scope="scope">
                            <span
                              class="wh-reminder-material-code-link"
                              :title="(scope.row.materialCode || '') + '（双击打开科室库存预警）'"
                              @dblclick.stop="handleDepartmentInventoryAlertMaterialCodeDblClick(scope.row)"
                            >{{ scope.row.materialCode || '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="产品名称" prop="materialName" min-width="140" show-overflow-tooltip />
                        <el-table-column label="规格" prop="materialSpeci" min-width="100" show-overflow-tooltip />
                        <el-table-column label="单位" prop="unitName" width="72" align="center" show-overflow-tooltip />
                        <el-table-column label="单价" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.unitPrice != null && scope.row.unitPrice !== ''">¥{{ formatReminderMoney(scope.row.unitPrice) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="数量" width="90" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span class="wh-reminder-inventory-qty-warn">{{ formatReminderInt(scope.row.qty) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="下限数量" width="96" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span>{{ formatReminderInt(scope.row.minQtyWarning) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="上限数量" width="96" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span>{{ formatReminderInt(scope.row.maxQtyWarning) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产厂家" prop="factoryName" min-width="120" show-overflow-tooltip />
                      </el-table>
                    </div>
                    <div
                      v-show="showDepartmentExpiryBlock"
                      v-loading="departmentExpiryLoading"
                      class="wh-reminder-near-expiry-wrap wh-reminder-near-expiry-wrap--full"
                    >
                      <div class="wh-reminder-apply-toolbar">
                        <div class="wh-reminder-detail-section-title">科室批次近效期（有效期距今天在 30 天及以内）</div>
                      </div>
                      <el-table
                        :data="departmentExpiryRows"
                        border
                        stripe
                        size="small"
                        class="wh-reminder-detail-table wh-reminder-near-expiry-table"
                        :max-height="reminderNearExpiryTableMaxHeight"
                        empty-text="暂无近效期科室库存"
                      >
                        <el-table-column type="index" label="序号" width="58" align="center" />
                        <el-table-column label="产品编码" prop="materialCode" min-width="110">
                          <template slot-scope="scope">
                            <span
                              class="wh-reminder-material-code-link"
                              :title="(scope.row.materialCode || '') + '（双击打开科室库存近效期预警）'"
                              @dblclick.stop="handleDepartmentNearExpiryMaterialCodeDblClick(scope.row)"
                            >{{ scope.row.materialCode || '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="产品名称" prop="materialName" min-width="140" show-overflow-tooltip />
                        <el-table-column label="规格" prop="materialSpeci" min-width="100" show-overflow-tooltip />
                        <el-table-column label="型号" prop="materialModel" min-width="100" show-overflow-tooltip />
                        <el-table-column label="单位" prop="unitName" width="72" align="center" show-overflow-tooltip />
                        <el-table-column label="数量" width="90" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span>{{ formatReminderInt(scope.row.qty) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="近效期天数" width="128" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span
                              v-if="departmentExpiryDaysIsNumeric(scope.row)"
                              class="wh-reminder-inventory-qty-warn"
                            >{{ scope.row.daysToExpiry }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="金额" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.amt != null && scope.row.amt !== ''">¥{{ formatReminderMoney(scope.row.amt) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="生产日期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.produceDate">{{ parseTime(scope.row.produceDate, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="有效期" width="110" align="center" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.expiryDate">{{ parseTime(scope.row.expiryDate, '{y}-{m}-{d}') }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                      </el-table>
                    </div>
                    <div
                      v-show="showDepartmentConsumeBlock"
                      v-loading="departmentConsumeLoading"
                      class="wh-reminder-near-expiry-wrap wh-reminder-near-expiry-wrap--full"
                    >
                      <div class="wh-reminder-apply-toolbar">
                        <div class="wh-reminder-detail-section-title">科室销提醒（患者费用明细 · 未处理 · 按科室权限）</div>
                      </div>
                      <el-table
                        :data="departmentConsumeRows"
                        border
                        stripe
                        size="small"
                        class="wh-reminder-detail-table wh-reminder-near-expiry-table"
                        :max-height="reminderNearExpiryTableMaxHeight"
                        empty-text="暂无科室销提醒"
                      >
                        <el-table-column type="index" label="序号" width="58" align="center" />
                        <el-table-column label="处理状态" min-width="96" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span>{{ scope.row.processStatusText || formatConsumeProcessStatus(scope.row.processStatus) }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="开单科室" prop="orderDeptName" min-width="100" show-overflow-tooltip />
                        <el-table-column label="执行科室" prop="execDeptName" min-width="100" show-overflow-tooltip />
                        <el-table-column label="病历号" prop="medicalRecordNo" min-width="120" show-overflow-tooltip />
                        <el-table-column label="姓名" prop="patientName" width="90" show-overflow-tooltip />
                        <el-table-column label="收费编码" prop="chargeItemId" min-width="110">
                          <template slot-scope="scope">
                            <span
                              class="wh-reminder-material-code-link"
                              :title="(scope.row.chargeItemId || '') + '（双击打开患者收费查询）'"
                              @dblclick.stop="handleDepartmentConsumeChargeItemDblClick(scope.row)"
                            >{{ scope.row.chargeItemId || '—' }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column label="收费名称" prop="itemName" min-width="140" show-overflow-tooltip />
                        <el-table-column label="规格" prop="specModel" min-width="100" show-overflow-tooltip />
                        <el-table-column label="单位" prop="unitName" width="72" align="center" show-overflow-tooltip />
                        <el-table-column label="单价" width="100" align="right" show-overflow-tooltip>
                          <template slot-scope="scope">
                            <span v-if="scope.row.unitPrice != null && scope.row.unitPrice !== ''">¥{{ formatReminderMoney(scope.row.unitPrice) }}</span>
                            <span v-else>—</span>
                          </template>
                        </el-table-column>
                      </el-table>
                    </div>
                  </template>
                  <div
                    v-show="messageReminderCategory === 'data'"
                    class="wh-reminder-panel-inner wh-reminder-placeholder"
                  >
                    <p class="wh-reminder-line">数据异常预警内容请在相关业务菜单中查看与处理。</p>
                  </div>
                  </template>
                </div>
              </div>
            </div>
          </div>
      </div>
    </transition>
    <!-- 入库/出库申请与审核、退货/退库申请与审核：取消 out-in + 0.5s 过渡，一点菜单就露页面壳 -->
    <transition
      :name="routeTransitionName"
      :mode="routeTransitionMode"
      @after-enter="onRouteViewEntered"
    >
      <keep-alive :include="cachedViews">
        <router-view v-if="!$route.meta.link" :key="key" />
      </keep-alive>
    </transition>
    <iframe-toggle />
  </section>
</template>

<script>
import { mapState, mapGetters } from 'vuex'
import iframeToggle from './IframeToggle/index'
import { fetchHomeWarehouseReminderCounts, fetchHomeWarehouseReminderApplyList, fetchHomeWarehouseReminderPurchaseList, fetchHomeWarehouseReminderNearExpiryList, fetchHomeWarehouseReminderInventoryAlertList, fetchHomeDepartmentReminderUnreceivedReceipt, fetchHomeDepartmentReminderNearExpiryList, fetchHomeDepartmentReminderInventoryAlertList, fetchHomeDepartmentReminderConsumeList } from '@/api/dashboard/home'
import { scheduleMainContentScrollReset } from '@/utils/reset-main-scroll'

export default {
  name: 'AppMain',
  components: { iframeToggle },
  data() {
    return {
      warehouseReminderLoading: false,
      warehouseReminder: { apply: 0, purchase: 0, nearExpiry: 0, inventoryAlert: 0 },
      warehouseReminderError: '',
      pendingApplyRows: [],
      pendingPurchaseRows: [],
      nearExpiryInventoryRows: [],
      inventoryAlertRows: [],
      /** 待出库申领单：all | pending | out，默认全部 */
      applyOutboundStatusFilter: 'all',
      /** 科室申购监控：all | pending | audited（与申领单筛选布局一致） */
      purchaseAuditStatusFilter: 'all',
      departmentUnreceivedLoading: false,
      departmentUnreceivedError: '',
      departmentUnreceivedRows: [],
      departmentUnreceivedBillCount: 0,
      /** 科室未收货确认：unread | read */
      departmentUnreceivedReadTab: 'unread',
      /** 本账号已读出库单号集合（localStorage 持久化） */
      departmentUnreceivedReadBillNos: [],
      departmentExpiryLoading: false,
      departmentExpiryError: '',
      departmentExpiryRows: [],
      departmentExpiryLineCount: 0,
      departmentInventoryLoading: false,
      departmentInventoryError: '',
      departmentInventoryRows: [],
      departmentInventoryLineCount: 0,
      departmentConsumeLoading: false,
      departmentConsumeRows: [],
      departmentConsumeLineCount: 0,
      /** 用于消息提醒明细表高度随视口变化 */
      reminderViewportHeight: typeof window !== 'undefined' ? window.innerHeight : 800
    }
  },
  computed: {
    /** 单据类明细表：铺满弹窗可用高度，避免右侧/下方大块留白 */
    reminderBillTableMaxHeight() {
      return Math.max(360, Math.floor(this.reminderViewportHeight * 0.76 - 240))
    },
    /** 近效期/库存预警多列表：略高于单据表（无未读 Tab） */
    reminderNearExpiryTableMaxHeight() {
      return Math.max(400, Math.floor(this.reminderViewportHeight * 0.76 - 200))
    },
    reminderSideMenus() {
      const all = [
        { key: 'warehouse', label: '仓库预警' },
        { key: 'department', label: '科室预警' },
        { key: 'data', label: '数据异常预警' }
      ]
      const keys = this.messageReminderKeys
      // null：从未配置 → 兼容旧数据，全部可见
      if (keys == null) {
        return all
      }
      const allow = new Set(Array.isArray(keys) ? keys : [])
      return all.filter(m => allow.has(m.key))
    },
    warehouseSubTabs() {
      return [
        { key: 'apply', label: '申领单预警' },
        { key: 'purchase', label: '申购单预警' },
        { key: 'inventory', label: '库存预警' },
        { key: 'nearExpiry', label: '库存近效期仓库预警' }
      ]
    },
    departmentSubTabs() {
      return [
        { key: 'unreceivedConfirm', label: '科室未收货确认预警' },
        { key: 'inventory', label: '科室库存预警' },
        { key: 'expiry', label: '科室有效期预警' },
        { key: 'consume', label: '科室销提醒' }
      ]
    },
    showWarehouseApplyBlock() {
      return this.warehouseReminderSubTab === 'apply'
    },
    showWarehousePurchaseBlock() {
      return this.warehouseReminderSubTab === 'purchase'
    },
    showWarehouseInventoryBlock() {
      return this.warehouseReminderSubTab === 'inventory'
    },
    showWarehouseNearExpiryBlock() {
      return this.warehouseReminderSubTab === 'nearExpiry'
    },
    showWarehouseBillBlock() {
      return this.showWarehouseApplyBlock || this.showWarehousePurchaseBlock
    },
    filteredWarehouseApplyRows() {
      const rows = this.pendingApplyRows || []
      return rows.filter(row => {
        if (this.shouldHideStaleOutboundRow(row)) return false
        const done = this.applyRowOutboundDone(row)
        if (this.applyOutboundStatusFilter === 'pending') return !done
        if (this.applyOutboundStatusFilter === 'out') return done
        return true
      })
    },
    filteredWarehousePurchaseRows() {
      const rows = this.pendingPurchaseRows || []
      return rows.filter(row => {
        if (this.shouldHideStalePurchaseAuditRow(row)) return false
        const done = this.purchaseRowAuditedDone(row)
        if (this.purchaseAuditStatusFilter === 'pending') return !done
        if (this.purchaseAuditStatusFilter === 'audited') return done
        return true
      })
    },
    showDepartmentUnreceivedBlock() {
      return this.departmentReminderSubTab === 'unreceivedConfirm'
    },
    showDepartmentInventoryBlock() {
      return this.departmentReminderSubTab === 'inventory'
    },
    showDepartmentExpiryBlock() {
      return this.departmentReminderSubTab === 'expiry'
    },
    showDepartmentConsumeBlock() {
      return this.departmentReminderSubTab === 'consume'
    },
    ...mapState({
      warehouseReminderVisible: state => state.app.warehouseReminderVisible,
      messageReminderCategory: state => state.app.messageReminderCategory,
      warehouseReminderSubTab: state => state.app.warehouseReminderSubTab,
      departmentReminderSubTab: state => state.app.departmentReminderSubTab
    }),
    ...mapGetters(['sidebarRouters', 'messageReminderKeys', 'userId']),
    departmentUnreceivedUnreadRows() {
      const readSet = new Set(this.departmentUnreceivedReadBillNos || [])
      return (this.departmentUnreceivedRows || []).filter(row => {
        const no = row && row.billNo != null ? String(row.billNo) : ''
        return no && !readSet.has(no)
      })
    },
    departmentUnreceivedReadRows() {
      const readSet = new Set(this.departmentUnreceivedReadBillNos || [])
      return (this.departmentUnreceivedRows || []).filter(row => {
        const no = row && row.billNo != null ? String(row.billNo) : ''
        return no && readSet.has(no)
      })
    },
    departmentUnreceivedDisplayRows() {
      return this.departmentUnreceivedReadTab === 'read'
        ? this.departmentUnreceivedReadRows
        : this.departmentUnreceivedUnreadRows
    },
    cachedViews() {
      return this.$store.state.tagsView.cachedViews
    },
    key() {
      return this.$route.path
    },
    /** 库房高频操作页关闭过渡，其它路由保持 fade-transform + out-in */
    isInstantOpenRoute() {
      return this.isInstantOpenTarget(this.$route)
    },
    routeTransitionName() {
      return this.isInstantOpenRoute ? '' : 'fade-transform'
    },
    routeTransitionMode() {
      return this.isInstantOpenRoute ? undefined : 'out-in'
    }
  },
  watch: {
    $route(to, from) {
      scheduleMainContentScrollReset(this.$el)
      if (!this.warehouseReminderVisible || !from || from.matched.length === 0) return
      if (to.path !== from.path) {
        this.closeWarehouseReminder()
      }
    },
    warehouseReminderVisible(val) {
      if (val) {
        this.syncReminderViewportHeight()
        this.ensureReminderCategoryAllowed()
        this.loadDepartmentUnreceivedReadBillNos()
      }
      if (val && this.messageReminderCategory === 'warehouse' && (this.showWarehouseBillBlock || this.showWarehouseNearExpiryBlock || this.showWarehouseInventoryBlock)) {
        this.loadWarehouseReminderCounts()
      }
      if (val && this.messageReminderCategory === 'department') {
        if (this.showDepartmentUnreceivedBlock) this.loadDepartmentReminderUnreceived()
        if (this.showDepartmentInventoryBlock) this.loadDepartmentReminderInventoryAlert()
        if (this.showDepartmentExpiryBlock) this.loadDepartmentReminderNearExpiry()
        if (this.showDepartmentConsumeBlock) this.loadDepartmentReminderConsume()
      }
    },
    reminderSideMenus() {
      if (this.warehouseReminderVisible) {
        this.ensureReminderCategoryAllowed()
      }
    },
    messageReminderCategory(val) {
      if (this.warehouseReminderVisible && val === 'warehouse' && (this.showWarehouseBillBlock || this.showWarehouseNearExpiryBlock || this.showWarehouseInventoryBlock)) {
        this.loadWarehouseReminderCounts()
      }
      if (this.warehouseReminderVisible && val === 'department') {
        if (this.showDepartmentUnreceivedBlock) this.loadDepartmentReminderUnreceived()
        if (this.showDepartmentInventoryBlock) this.loadDepartmentReminderInventoryAlert()
        if (this.showDepartmentExpiryBlock) this.loadDepartmentReminderNearExpiry()
        if (this.showDepartmentConsumeBlock) this.loadDepartmentReminderConsume()
      }
    },
    warehouseReminderSubTab() {
      if (this.warehouseReminderVisible && this.messageReminderCategory === 'warehouse' && (this.showWarehouseBillBlock || this.showWarehouseNearExpiryBlock || this.showWarehouseInventoryBlock)) {
        this.loadWarehouseReminderCounts()
      }
    },
    departmentReminderSubTab() {
      if (this.warehouseReminderVisible && this.messageReminderCategory === 'department') {
        if (this.showDepartmentUnreceivedBlock) this.loadDepartmentReminderUnreceived()
        if (this.showDepartmentInventoryBlock) this.loadDepartmentReminderInventoryAlert()
        if (this.showDepartmentExpiryBlock) this.loadDepartmentReminderNearExpiry()
        if (this.showDepartmentConsumeBlock) this.loadDepartmentReminderConsume()
      }
    }
  },
  mounted() {
    this._onReminderViewportResize = () => this.syncReminderViewportHeight()
    window.addEventListener('resize', this._onReminderViewportResize)
  },
  beforeDestroy() {
    if (this._onReminderViewportResize) {
      window.removeEventListener('resize', this._onReminderViewportResize)
    }
  },
  methods: {
    /** 同步视口高度，供消息提醒明细表 max-height 计算 */
    syncReminderViewportHeight() {
      if (typeof window !== 'undefined') {
        this.reminderViewportHeight = window.innerHeight
      }
    },
    /** 当前分类无权限时切到第一个已授权分类 */
    ensureReminderCategoryAllowed() {
      const menus = this.reminderSideMenus || []
      if (!menus.length) {
        return
      }
      if (!menus.some(m => m.key === this.messageReminderCategory)) {
        this.$store.commit('app/SET_MESSAGE_REMINDER_CATEGORY', menus[0].key)
      }
    },
    /** 首开加速路由识别（标题 / 路径）：库房高频页 + 基础资料维护页 */
    isInstantOpenTarget(route) {
      if (!route) return false
      const title = (route.meta && route.meta.title) ? String(route.meta.title).trim() : ''
      const instantTitles = {
        '到货验收': true,
        '出库申请': true,
        '出库审核': true,
        '入库审核': true,
        '退货申请': true,
        '退货审核': true,
        '退库申请': true,
        '退库审核': true,
        '入/退货查询': true,
        '入/退货明细表': true,
        '入/退货汇总表': true,
        '出/退库查询': true,
        '出/退库明细表': true,
        '出/退库汇总表': true,
        '出/退库汇总(供应商)': true,
        '出/退库汇总(科室)': true,
        '库存查询': true,
        '库存明细查询': true,
        '库存汇总查询': true,
        '进销存明细表': true,
        '库存预警': true,
        '有效期预警表': true,
        '库存分布分析表': true,
        '耗材产品维护': true,
        '仓库维护': true,
        '打印设置': true,
        '科室维护': true,
        '供应商维护': true,
        '厂家维护': true,
        '单位维护': true,
        '主数据变更快照': true,
        '耗材对照': true,
        '定数监测': true,
        '分类维护': true,
        '财务分类维护': true,
        '材料类别维护': true,
        '库房分类维护': true,
        '货位维护': true,
        '18类重点耗材维护': true,
        '收费项目维护': true,
        '采购计划': true,
        '采购计划审核': true,
        '预测补货': true,
        '订单审查': true,
        '订单发布': true,
        '采购报表综合查询': true,
        '云平台编码绑定': true,
        '平台供应商信息': true,
        '调价申请': true,
        '调价审核': true,
        '调价报表查询': true,
        '科室申领': true,
        '申领单审核': true,
        '科室领用明细': true,
        '科室申购': true,
        '申购单审核': true,
        '科室采购表': true,
        '收货确认': true,
        '科室库存查询': true,
        '科室库存预警设置': true,
        '扫码消耗': true,
        '科室批量消耗': true,
        '患者收费查询': true,
        '科室消耗追溯': true,
        '盘点申请（科室）': true,
        '盘点审核（科室）': true,
        '科室盈亏处理': true,
        '新品申购申请': true,
        '新品申购审批': true,
        '备货验收': true,
        '备货出库': true,
        '备货退库': true,
        '备货退货': true,
        '备货查询': true,
        '高值科室库存查询': true,
        '高值核销确认': true,
        '高值追溯': true,
        '住院高值扫码': true,
        '高值扫描核销': true,
        '跟台管理': true,
        '高值备货库存': true,
        '月结存初始化': true,
        '月结存报表': true,
        '结算申请': true,
        '发票管理': true,
        '结算审核': true,
        '发票录入': true,
        '仓库结算单': true,
        '供应商结算单': true,
        '财务结算汇总': true,
        '卫材入出库汇总': true,
        '用户管理': true,
        '角色管理': true,
        '菜单管理': true,
        '工作组': true,
        '操作日志': true,
        '登录日志': true,
        '字典管理': true,
        '参数设置': true,
        '数据备份管理': true,
        'HIS计费自动处理': true
      }
      if (instantTitles[title]) return true
      const path = String(route.path || '').toLowerCase().replace(/\/+$/, '')
      const pathHits = [
        'inwarehouse/apply', 'in-warehouse/apply',
        'outwarehouse/apply', 'out-warehouse/apply',
        'inwarehouse/audit', 'in-warehouse/audit',
        'outwarehouse/audit', 'out-warehouse/audit',
        'inwarehouse/inwarehousequery', 'in-warehouse/inwarehousequery',
        'outwarehouse/outwarehousequery', 'out-warehouse/outwarehousequery',
        'refundgoodsapply', 'refundgoodsaudit',
        'refunddepotapply', 'refunddepotaudit',
        'inwarehouse/refundgoods', 'outwarehouse/refunddepot',
        'warehouse/inventory',
        'foundation/material', 'foundation/warehouse', 'foundation/depart',
        'foundation/supplier', 'foundation/factory', 'foundation/unit',
        'foundation/mastersnapshot', 'foundation/materialcompare',
        'foundation/financecategory', 'foundation/materialcategory',
        'foundation/warehousecategory', 'foundation/location',
        'foundation/focus18', 'foundation/chargeitem', 'foundation/scmsupplier',
        'system/printsetting', 'monitoring/fixednumber', 'fixednumber',
        'caigou/jihua', 'caigou/forecast', 'caigou/dingdan', 'caigou/shenhe',
        'caigou/publish', 'caigou/report', 'caigou/scmbind', 'caigou/priceadjust',
        'department/dapply', 'department/dapplyaudit', 'department/consumedetail',
        'department/dpurchaseagg', 'department/dpurchaseaggaudit', 'department/purchasedetail',
        'department/receiptconfirm', 'department/depinventory', 'department/inventorywarning',
        'department/batchconsume', 'department/patientcharge', 'department/departmentconsumption',
        'department/stocktaking', 'department/stocktakingaudit', 'department/deptprofitloss',
        'department/newproductapply', 'department/newproductaudit',
        'gzorder/apply', 'gzorder/audit', 'gzorder/refund', 'gzorder/goodsapply', 'gzorder/goodsaudit',
        'gzorder/follow', 'gz/stockquery', 'gz/depotinventory', 'gz/retrospect',
        'gz/highchargeconfirm', 'gz/highchargescan', 'gz/zyjf',
        'gzdepartment/gzdepinventory',
        'yj/init', 'yj/statement', 'settlement/apply', 'settlement/audit',
        'finance/invoice', 'fp/init', 'finance/whsettlement', 'finance/suppsettlement',
        'finance/settlementsummary', 'finance/medicalstocksummary',
        'system/user', 'system/role', 'system/menu', 'system/post',
        'monitor/operlog', 'monitor/logininfor',
        'system/dict', 'system/config', 'system/databackup',
        'material/system/billingsetting', 'billingsetting'
      ]
      for (let i = 0; i < pathHits.length; i++) {
        if (path.indexOf(pathHits[i]) !== -1) return true
      }
      if ((path.endsWith('/apply') || path.endsWith('/audit')) &&
        (path.indexOf('inwarehouse') !== -1 || path.indexOf('outwarehouse') !== -1)) {
        return true
      }
      return false
    },
    onRouteViewEntered() {
      scheduleMainContentScrollReset(this.$el)
    },
    departmentSubTabBadge(key) {
      const u = this.departmentUnreceivedUnreadRows.length
      const e = Number(this.departmentExpiryLineCount) || 0
      const inv = Number(this.departmentInventoryLineCount) || 0
      const c = Number(this.departmentConsumeLineCount) || 0
      if (key === 'unreceivedConfirm' && u > 0) {
        return u
      }
      if (key === 'inventory' && inv > 0) {
        return inv
      }
      if (key === 'expiry' && e > 0) {
        return e
      }
      if (key === 'consume' && c > 0) {
        return c
      }
      return 0
    },
    warehouseSubTabBadge(key) {
      if (key === 'apply' && this.warehouseReminder.apply > 0) {
        return this.warehouseReminder.apply
      }
      if (key === 'purchase' && this.warehouseReminder.purchase > 0) {
        return this.warehouseReminder.purchase
      }
      const ne = Number(this.warehouseReminder.nearExpiry) || 0
      if (key === 'nearExpiry' && ne > 0) {
        return ne
      }
      const ia = Number(this.warehouseReminder.inventoryAlert) || 0
      if (key === 'inventory' && ia > 0) {
        return ia
      }
      return 0
    },
    selectReminderCategory(key) {
      this.$store.commit('app/SET_MESSAGE_REMINDER_CATEGORY', key)
      if (key === 'warehouse') {
        this.$store.commit('app/SET_WAREHOUSE_REMINDER_SUB_TAB', 'apply')
        this.loadWarehouseReminderCounts()
      } else if (key === 'department') {
        this.$store.commit('app/SET_DEPARTMENT_REMINDER_SUB_TAB', 'unreceivedConfirm')
      }
    },
    selectDepartmentSubTab(key) {
      this.$store.commit('app/SET_DEPARTMENT_REMINDER_SUB_TAB', key)
    },
    selectWarehouseSubTab(key) {
      this.$store.commit('app/SET_WAREHOUSE_REMINDER_SUB_TAB', key)
      if (key === 'apply' || key === 'purchase' || key === 'nearExpiry' || key === 'inventory') {
        this.loadWarehouseReminderCounts()
      }
    },
    closeWarehouseReminder() {
      this.$store.dispatch('app/closeWarehouseReminder')
    },
    joinSidebarRoutePath(base, segment) {
      const s = segment != null ? String(segment).trim() : ''
      if (!s || s === '/') return base || '/'
      if (s.startsWith('/')) return s.replace(/\/+/g, '/')
      const b = (base || '').replace(/\/$/, '')
      if (!b || b === '/') return `/${s}`.replace(/\/+/g, '/')
      return `${b}/${s}`.replace(/\/+/g, '/')
    },
    findSidebarPathByMetaTitle(routes, title, parentPath) {
      for (const route of routes || []) {
        if (route.hidden) continue
        const nextPath = this.joinSidebarRoutePath(parentPath, route.path)
        if (route.meta && route.meta.title === title) {
          return nextPath.startsWith('/') ? nextPath : `/${nextPath}`
        }
        if (route.children && route.children.length) {
          const baseForChildren = nextPath === '/' ? '' : nextPath
          const hit = this.findSidebarPathByMetaTitle(route.children, title, baseForChildren)
          if (hit) return hit
        }
      }
      return ''
    },
    /** 同标题多菜单时收集全部路径（如「科室库存查询」可能对应库房侧与科室侧不同路由） */
    findSidebarPathsByMetaTitle(routes, title, parentPath) {
      const out = []
      for (const route of routes || []) {
        if (route.hidden) continue
        const nextPath = this.joinSidebarRoutePath(parentPath, route.path)
        if (route.meta && route.meta.title === title) {
          const p = nextPath.startsWith('/') ? nextPath : `/${nextPath}`
          out.push(String(p).replace(/\/+/g, '/'))
        }
        if (route.children && route.children.length) {
          const baseForChildren = nextPath === '/' ? '' : nextPath
          out.push(...this.findSidebarPathsByMetaTitle(route.children, title, baseForChildren))
        }
      }
      return out
    },
    resolveOutWarehouseApplyMenuPath() {
      const fromMenu = this.findSidebarPathByMetaTitle(this.sidebarRouters, '出库申请', '')
      return fromMenu || '/warehouse/outWarehouse/apply'
    },
    /** 科室收货确认（与侧栏菜单标题一致） */
    resolveReceiptConfirmMenuPath() {
      const fromMenu = this.findSidebarPathByMetaTitle(this.sidebarRouters, '收货确认', '')
      return fromMenu || '/department/receiptConfirm/index'
    },
    handleDepartmentUnreceivedBillNoDblClick(billNo) {
      if (!billNo) return
      this.markDepartmentUnreceivedBillRead(billNo)
      const path = this.resolveReceiptConfirmMenuPath()
      this.closeWarehouseReminder()
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('收货确认', path, { billNo: String(billNo) })
      } else {
        this.$router.push({ path, query: { billNo: String(billNo) } })
      }
    },
    departmentUnreceivedReadStorageKey() {
      const uid = this.userId != null ? String(this.userId) : '0'
      return `spd_dept_unreceived_read_${uid}`
    },
    loadDepartmentUnreceivedReadBillNos() {
      try {
        const raw = localStorage.getItem(this.departmentUnreceivedReadStorageKey())
        const arr = raw ? JSON.parse(raw) : []
        this.departmentUnreceivedReadBillNos = Array.isArray(arr)
          ? arr.map(x => String(x)).filter(Boolean)
          : []
      } catch (e) {
        this.departmentUnreceivedReadBillNos = []
      }
    },
    persistDepartmentUnreceivedReadBillNos() {
      try {
        localStorage.setItem(
          this.departmentUnreceivedReadStorageKey(),
          JSON.stringify(this.departmentUnreceivedReadBillNos || [])
        )
      } catch (e) {
        // ignore
      }
    },
    markDepartmentUnreceivedBillRead(billNo) {
      const no = billNo != null ? String(billNo) : ''
      if (!no) return
      const list = (this.departmentUnreceivedReadBillNos || []).slice()
      if (!list.includes(no)) {
        list.push(no)
        this.departmentUnreceivedReadBillNos = list
        this.persistDepartmentUnreceivedReadBillNos()
      }
    },
    /** 科室请购审核 / 科室申购审核 菜单路径（与后台菜单名称一致） */
    resolvePurchaseAuditMenuPath() {
      const titles = ['科室请购审核', '科室申购审核']
      for (let i = 0; i < titles.length; i++) {
        const p = this.findSidebarPathByMetaTitle(this.sidebarRouters, titles[i], '')
        if (p) return p
      }
      return '/department/dPurchaseAudit/index'
    },
    /** 库存查询（内含各库存 Tab），与侧栏菜单标题一致 */
    resolveExpiryAlertInventoryPath() {
      const fromMenu = this.findSidebarPathByMetaTitle(this.sidebarRouters, '库存查询', '')
      return fromMenu || '/warehouse/inventory/index'
    },
    /** 科室管理下「科室库存查询」（多 Tab 含近效期），与侧栏菜单标题一致；优先匹配路径含 depInventory 的菜单项 */
    resolveDepartmentDepInventoryQueryPath() {
      const paths = this.findSidebarPathsByMetaTitle(this.sidebarRouters, '科室库存查询', '') || []
      const depInv = paths.find((p) => String(p).includes('depInventory'))
      if (depInv) return depInv
      if (paths.length === 1) return paths[0]
      return '/department/depInventory/index'
    },
    resolvePatientChargeQueryPath() {
      const fromMenu = this.findSidebarPathByMetaTitle(this.sidebarRouters, '患者收费查询', '')
      return fromMenu || '/department/patientCharge/index'
    },
    formatConsumeProcessStatus(code) {
      const map = {
        PENDING_CONSUME: '未处理',
        CONSUMING: '核销中',
        PARTIALLY_CONSUMED: '部分消耗',
        CONSUMED: '已消耗',
        REFUNDED: '已退费',
        REFUND_RETURNED: '退费已返还'
      }
      if (!code) return '—'
      return map[code] || String(code)
    },
    handleInventoryAlertCellDblClick(row, column) {
      if (!column || column.property !== 'materialCode') return
      this.handleInventoryAlertMaterialCodeDblClick(row)
    },
    handleInventoryAlertMaterialCodeDblClick(row) {
      if (!row) return
      const raw = row.materialCode != null && row.materialCode !== '' ? row.materialCode : row.material_code
      if (raw == null || String(raw).trim() === '') return
      const materialName = String(raw).trim()
      if (!materialName) return
      const path = this.resolveExpiryAlertInventoryPath()
      this.closeWarehouseReminder()
      const query = { tab: 'alert', materialName, alertStatus: '1' }
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('库存查询', path, query)
      } else {
        this.$router.push({ path, query })
      }
    },
    handleNearExpiryInventoryCellDblClick(row, column) {
      if (!column || column.property !== 'materialCode') return
      this.handleNearExpiryMaterialCodeDblClick(row)
    },
    handleNearExpiryMaterialCodeDblClick(row) {
      if (!row) return
      const raw = row.materialCode != null && row.materialCode !== '' ? row.materialCode : row.material_code
      if (raw == null || String(raw).trim() === '') return
      const materialName = String(raw).trim()
      if (!materialName) return
      const path = this.resolveExpiryAlertInventoryPath()
      this.closeWarehouseReminder()
      const query = { tab: 'expiry', materialName, daysToExpiry: '30' }
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('库存查询', path, query)
      } else {
        this.$router.push({ path, query })
      }
    },
    /** 科室预警-科室有效期预警：跳转科室库存查询「科室库存近效期预警」Tab，勿复用库房有效期预警表 */
    handleDepartmentNearExpiryMaterialCodeDblClick(row) {
      if (!row) return
      const raw = row.materialCode != null && row.materialCode !== '' ? row.materialCode : row.material_code
      if (raw == null || String(raw).trim() === '') return
      const materialKeyword = String(raw).trim()
      if (!materialKeyword) return
      const path = this.resolveDepartmentDepInventoryQueryPath()
      this.closeWarehouseReminder()
      const query = { tab: 'nearExpiry', materialKeyword }
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('科室库存查询', path, query)
      } else {
        this.$router.push({ path, query })
      }
    },
    /** 科室预警-科室库存预警：跳转科室库存查询「科室库存预警」Tab */
    handleDepartmentInventoryAlertMaterialCodeDblClick(row) {
      if (!row) return
      const raw = row.materialCode != null && row.materialCode !== '' ? row.materialCode : row.material_code
      if (raw == null || String(raw).trim() === '') return
      const materialKeyword = String(raw).trim()
      if (!materialKeyword) return
      const path = this.resolveDepartmentDepInventoryQueryPath()
      this.closeWarehouseReminder()
      const query = { tab: 'alert', materialKeyword }
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('科室库存查询', path, query)
      } else {
        this.$router.push({ path, query })
      }
    },
    handleDepartmentConsumeChargeItemDblClick(row) {
      if (!row) return
      const raw = row.chargeItemId != null && row.chargeItemId !== '' ? row.chargeItemId : row.charge_item_id
      if (raw == null || String(raw).trim() === '') return
      const chargeItemId = String(raw).trim()
      if (!chargeItemId) return
      const path = this.resolvePatientChargeQueryPath()
      this.closeWarehouseReminder()
      const query = { chargeItemId, processed: 'N' }
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('患者收费查询', path, query)
      } else {
        this.$router.push({ path, query })
      }
    },
    handlePurchaseBillNoDblClick(purchaseBillNo) {
      if (!purchaseBillNo) return
      const path = this.resolvePurchaseAuditMenuPath()
      this.closeWarehouseReminder()
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('科室请购审核', path, { purchaseBillNo: String(purchaseBillNo) })
      } else {
        this.$router.push({ path, query: { purchaseBillNo: String(purchaseBillNo) } })
      }
    },
    handleDeptApplyBillNoDblClick(applyBillNo) {
      if (!applyBillNo) return
      const path = this.resolveOutWarehouseApplyMenuPath()
      this.closeWarehouseReminder()
      if (this.$tab && typeof this.$tab.openPage === 'function') {
        this.$tab.openPage('出库申请', path, { refBillNo: String(applyBillNo) })
      } else {
        this.$router.push({ path, query: { refBillNo: String(applyBillNo) } })
      }
    },
    formatReminderMoney(v) {
      const n = parseFloat(v)
      if (!Number.isFinite(n)) return '0'
      return this.formatAmount ? this.formatAmount(n) : String(n)
    },
    formatReminderInt(v) {
      if (v === null || v === undefined || v === '') return '—'
      const n = Math.round(Number(v))
      return Number.isFinite(n) ? String(n) : '—'
    },
    /** 存在关联且已审核完成的出库单（以出库审核时间为准） */
    applyRowOutboundDone(row) {
      return !!(row && row.lastOutboundAuditDate)
    },
    /** 已出库满 24 小时不再展示（任意筛选下均隐藏） */
    shouldHideStaleOutboundRow(row) {
      if (!this.applyRowOutboundDone(row)) return false
      const t = new Date(row.lastOutboundAuditDate).getTime()
      if (!Number.isFinite(t)) return false
      return Date.now() - t >= 86400000
    },
    /** 已审核（存在 lastPurchaseAuditDate） */
    purchaseRowAuditedDone(row) {
      return !!(row && row.lastPurchaseAuditDate)
    },
    /** 已审核满 24 小时不再展示（与申领单已出库规则一致） */
    shouldHideStalePurchaseAuditRow(row) {
      if (!this.purchaseRowAuditedDone(row)) return false
      const t = new Date(row.lastPurchaseAuditDate).getTime()
      if (!Number.isFinite(t)) return false
      return Date.now() - t >= 86400000
    },
    async loadWarehouseReminderDetails() {
      if (this.showWarehouseBillBlock) {
        if (this.showWarehouseApplyBlock) {
          this.applyOutboundStatusFilter = 'all'
          try {
            const res = await fetchHomeWarehouseReminderApplyList()
            const raw = res && res.data
            this.pendingApplyRows = Array.isArray(raw) ? raw : []
          } catch (e) {
            this.pendingApplyRows = []
          }
        } else {
          this.pendingApplyRows = []
        }
        if (this.showWarehousePurchaseBlock) {
          this.purchaseAuditStatusFilter = 'all'
          try {
            const res = await fetchHomeWarehouseReminderPurchaseList()
            const raw = res && res.data
            this.pendingPurchaseRows = Array.isArray(raw) ? raw : []
          } catch (e) {
            this.pendingPurchaseRows = []
          }
        } else {
          this.pendingPurchaseRows = []
        }
      } else {
        this.pendingApplyRows = []
        this.pendingPurchaseRows = []
      }
      if (this.showWarehouseNearExpiryBlock) {
        try {
          const res = await fetchHomeWarehouseReminderNearExpiryList()
          const raw = res && res.data
          this.nearExpiryInventoryRows = Array.isArray(raw) ? raw : []
        } catch (e) {
          this.nearExpiryInventoryRows = []
        }
      } else {
        this.nearExpiryInventoryRows = []
      }
      if (this.showWarehouseInventoryBlock) {
        try {
          const res = await fetchHomeWarehouseReminderInventoryAlertList()
          const raw = res && res.data
          this.inventoryAlertRows = Array.isArray(raw) ? raw : []
        } catch (e) {
          this.inventoryAlertRows = []
        }
      } else {
        this.inventoryAlertRows = []
      }
    },
    async loadDepartmentReminderUnreceived() {
      if (!this.warehouseReminderVisible || this.messageReminderCategory !== 'department' || !this.showDepartmentUnreceivedBlock) {
        return
      }
      this.loadDepartmentUnreceivedReadBillNos()
      this.departmentUnreceivedLoading = true
      this.departmentUnreceivedError = ''
      try {
        const res = await fetchHomeDepartmentReminderUnreceivedReceipt()
        const d = (res && res.data) || {}
        this.departmentUnreceivedBillCount = Number(d.billCount) || 0
        const raw = d.bills
        this.departmentUnreceivedRows = Array.isArray(raw) ? raw : []
      } catch (e) {
        this.departmentUnreceivedBillCount = 0
        this.departmentUnreceivedRows = []
        this.departmentUnreceivedError = (e && e.message) ? String(e.message) : '加载失败，请稍后重试'
      } finally {
        this.departmentUnreceivedLoading = false
      }
    },
    departmentExpiryDaysIsNumeric(row) {
      const v = row && row.daysToExpiry
      return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))
    },
    async loadDepartmentReminderNearExpiry() {
      if (!this.warehouseReminderVisible || this.messageReminderCategory !== 'department' || !this.showDepartmentExpiryBlock) {
        return
      }
      this.departmentExpiryLoading = true
      this.departmentExpiryError = ''
      try {
        const res = await fetchHomeDepartmentReminderNearExpiryList()
        const d = (res && res.data) || {}
        this.departmentExpiryLineCount = Number(d.lineCount) || 0
        const raw = d.lines
        this.departmentExpiryRows = Array.isArray(raw) ? raw : []
      } catch (e) {
        this.departmentExpiryLineCount = 0
        this.departmentExpiryRows = []
        this.departmentExpiryError = ''
      } finally {
        this.departmentExpiryLoading = false
      }
    },
    async loadDepartmentReminderInventoryAlert() {
      if (!this.warehouseReminderVisible || this.messageReminderCategory !== 'department' || !this.showDepartmentInventoryBlock) {
        return
      }
      this.departmentInventoryLoading = true
      this.departmentInventoryError = ''
      try {
        const res = await fetchHomeDepartmentReminderInventoryAlertList()
        const d = (res && res.data) || {}
        this.departmentInventoryLineCount = Number(d.lineCount) || 0
        const raw = d.lines
        this.departmentInventoryRows = Array.isArray(raw) ? raw : []
      } catch (e) {
        this.departmentInventoryLineCount = 0
        this.departmentInventoryRows = []
        this.departmentInventoryError = ''
      } finally {
        this.departmentInventoryLoading = false
      }
    },
    async loadDepartmentReminderConsume() {
      if (!this.warehouseReminderVisible || this.messageReminderCategory !== 'department' || !this.showDepartmentConsumeBlock) {
        return
      }
      this.departmentConsumeLoading = true
      try {
        const res = await fetchHomeDepartmentReminderConsumeList()
        const d = (res && res.data) || {}
        this.departmentConsumeLineCount = Number(d.lineCount) || 0
        const raw = d.lines
        this.departmentConsumeRows = Array.isArray(raw) ? raw : []
      } catch (e) {
        this.departmentConsumeLineCount = 0
        this.departmentConsumeRows = []
      } finally {
        this.departmentConsumeLoading = false
      }
    },
    async loadWarehouseReminderCounts() {
      this.warehouseReminderLoading = true
      this.warehouseReminderError = ''
      try {
        const res = await fetchHomeWarehouseReminderCounts()
        const d = (res && res.data) || {}
        this.warehouseReminder = {
          apply: Number(d.pendingApplyBillCount) || 0,
          purchase: Number(d.pendingPurchaseBillCount) || 0,
          nearExpiry: Number(d.nearExpiryInventoryLineCount) || 0,
          inventoryAlert: Number(d.inventoryAlertLineCount) || 0
        }
        await this.loadWarehouseReminderDetails()
      } catch (e) {
        this.warehouseReminder = { apply: 0, purchase: 0, nearExpiry: 0, inventoryAlert: 0 }
        this.pendingApplyRows = []
        this.pendingPurchaseRows = []
        this.nearExpiryInventoryRows = []
        this.inventoryAlertRows = []
        this.warehouseReminderError = (e && e.message) ? String(e.message) : '加载失败，请稍后重试'
      } finally {
        this.warehouseReminderLoading = false
        this.$store.dispatch('app/refreshMessageReminderBadge')
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.app-main {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  position: relative;
  overflow-x: hidden;
  overflow-y: auto;
}

.wh-reminder-local-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wh-reminder-local-content {
  background: #fff;
  width: 80%;
  height: 80%;
  max-height: 76vh;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-bottom: 13px;
  box-sizing: border-box;
  border-radius: 4px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
}

.wh-reminder-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 20px;
  border-bottom: 1px solid var(--spd-side-theme, #2C569A);
  background: var(--spd-side-theme, #2C569A);
  min-height: 40px;
  flex-shrink: 0;
}

.wh-reminder-modal-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--spd-side-theme-on, #fff);
  line-height: 1.4;
}

.wh-reminder-close-btn {
  border: none !important;
  background: transparent !important;
  color: var(--spd-side-theme-on, #fff) !important;
}

.wh-reminder-close-btn:hover,
.wh-reminder-close-btn:focus {
  background: rgba(255, 255, 255, 0.12) !important;
  color: var(--spd-side-theme-on, #fff) !important;
  border-color: transparent !important;
}

.wh-reminder-modal-body {
  flex: 1;
  padding: 0;
  background: #fff;
  box-sizing: border-box;
  overflow: hidden;
}

.wh-reminder-body-layout {
  display: flex;
  align-items: stretch;
  min-height: 0;
  height: 100%;
}

.wh-reminder-aside {
  flex: 0 0 160px;
  width: 160px;
  background: #fff;
  border-right: 1px solid #ebeef5;
  box-sizing: border-box;
}

.wh-reminder-side-menu {
  padding: 8px 0 16px;
  user-select: none;
}

.wh-reminder-side-item {
  padding: 12px 16px;
  font-size: 14px;
  line-height: 1.5;
  color: #303133;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.wh-reminder-side-item:hover {
  color: #409eff;
  background: #f5f7fa;
}

.wh-reminder-side-item.active {
  color: #409eff;
  font-weight: 500;
  background: #ecf5ff;
}

.wh-reminder-side-empty,
.wh-reminder-empty-auth {
  padding: 24px 16px;
  color: #909399;
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
}

.wh-reminder-panel {
  flex: 1;
  min-width: 0;
  min-height: 120px;
  padding: 16px 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.wh-reminder-sub-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 0;
  margin: 0 0 16px;
  padding: 0;
  border-bottom: 1px solid #ebeef5;
  user-select: none;
  flex-shrink: 0;
}

.wh-reminder-sub-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  font-size: 14px;
  line-height: 1.5;
  color: #606266;
  cursor: pointer;
  transition: color 0.2s;
}

.wh-reminder-sub-tab:hover {
  color: #409eff;
}

.wh-reminder-sub-tab.active {
  color: #409eff;
  font-weight: 500;
}

.wh-reminder-sub-tab.active::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: -1px;
  height: 2px;
  background: #409eff;
}

.wh-reminder-sub-tab-badge {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #f56c6c;
  color: #fff;
  font-size: 12px;
  line-height: 18px;
  text-align: center;
  box-sizing: border-box;
}

.wh-reminder-panel-inner {
  width: 100%;
  max-width: none;
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
}

.wh-reminder-bill-layout {
  width: 100%;
  min-height: 120px;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.wh-reminder-bill-right {
  width: 100%;
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.wh-reminder-table-section {
  width: 100%;
  min-width: 0;
  flex: 1;
}

/* 「全部」Tab 下申领与申购两块上下排列时间距 */
.wh-reminder-table-section--purchase {
  margin-top: 20px;
}

.wh-reminder-error--above-table {
  margin-bottom: 12px;
}

.wh-reminder-detail-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

.wh-reminder-apply-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.wh-reminder-status-filter {
  width: 120px;
}

.wh-reminder-bill-no-link {
  cursor: pointer;
  color: #409eff;
  user-select: none;
}

/* 近效期表：覆盖 .el-table .cell 默认色，避免编码不像链接 */
.wh-reminder-near-expiry-wrap ::v-deep .wh-reminder-material-code-link {
  color: #409eff !important;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
  user-select: none;
}

.wh-reminder-near-expiry-wrap ::v-deep .wh-reminder-material-code-link:hover {
  color: #66b1ff !important;
}

.wh-reminder-inventory-qty-warn {
  color: #f56c6c !important;
  font-weight: 600;
}

.wh-reminder-detail-table {
  width: 100%;
}

.wh-reminder-read-tabs {
  margin-bottom: 12px;
  flex-shrink: 0;
}

.wh-reminder-read-tabs ::v-deep .el-tabs__header {
  margin-bottom: 12px;
}

.wh-reminder-read-tabs ::v-deep .el-tabs__item {
  height: 34px;
  line-height: 34px;
  font-size: 13px;
}

.wh-reminder-read-tabs ::v-deep .el-tabs__item .wh-reminder-sub-tab-badge {
  margin-left: 6px;
  vertical-align: middle;
}

.wh-reminder-read-tabs ::v-deep .el-tabs__content {
  display: none;
}

/* 与仓库侧近效期/库存预警一致：铺满右侧内容区 */
.wh-reminder-near-expiry-wrap {
  width: 100%;
  max-width: none;
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
}

.wh-reminder-near-expiry-wrap--full {
  width: 100%;
  max-width: none;
  box-sizing: border-box;
}

.wh-reminder-placeholder .wh-reminder-line {
  color: #606266;
}

.wh-reminder-line {
  margin: 0 0 20px;
  font-size: 16px;
  color: #303133;
  line-height: 1.65;
}

.wh-reminder-label {
  color: #606266;
}

.wh-reminder-value {
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
}

.wh-reminder-error {
  margin: 8px 0 0;
  font-size: 14px;
  color: #f56c6c;
}

.wh-modal-fade-enter-active {
  transition: opacity 0.18s ease;
}

.wh-modal-fade-leave-active {
  transition: opacity 0.1s ease;
}

.wh-modal-fade-enter,
.wh-modal-fade-leave-to {
  opacity: 0;
}
</style>

<style lang="scss">
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background-color: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background-color: #c0c0c0;
  border-radius: 3px;
}

/* 消息提醒明细表：横向滚动条加粗，便于拖动（对齐列表页 12px） */
.wh-reminder-local-content .wh-reminder-detail-table .el-table__body-wrapper::-webkit-scrollbar,
.wh-reminder-local-content .wh-reminder-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.wh-reminder-local-content .wh-reminder-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.wh-reminder-local-content .wh-reminder-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.wh-reminder-local-content .wh-reminder-detail-table .el-table__body-wrapper::-webkit-scrollbar-track,
.wh-reminder-local-content .wh-reminder-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track {
  background-color: #f1f1f1 !important;
  border-radius: 3px !important;
}

.wh-reminder-local-content .wh-reminder-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.wh-reminder-local-content .wh-reminder-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb {
  background-color: #a8a8a8 !important;
  border-radius: 3px !important;
  min-height: 24px !important;
  min-width: 40px !important;
}

.wh-reminder-local-content .wh-reminder-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.wh-reminder-local-content .wh-reminder-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover {
  background-color: #909399 !important;
}
</style>

<style lang="scss">
#app .main-container .app-main .wh-reminder-local-mask {
  left: -8px;
  right: -8px;
  width: auto;
}
</style>
