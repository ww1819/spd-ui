<template>
  <!-- 方案 A：v-show 关窗瞬时隐藏；布局参考产品档案维护（基础信息 / 合同信息 Tab） -->
  <div v-show="open" class="local-modal-mask supplier-drawer-mask">
    <div class="local-modal-content supplier-modal-content supplier-drawer-panel">
      <div class="modal-header supplier-modal-header">
        <div class="modal-title">{{ title }}</div>
        <el-button size="small" class="close-btn" @click="cancel">关闭</el-button>
      </div>

      <el-tabs v-model="activeTab" class="supplier-detail-tabs" @tab-click="onTabClick">
        <el-tab-pane name="form">
          <span slot="label"><span class="supplier-tab-label">基础信息</span></span>
          <div class="supplier-tab-pane-body">
            <el-form ref="form" :model="form" :rules="rules" label-width="100px" size="small" class="supplier-form-grid">
                  <el-row :gutter="16">
                    <el-col :span="6">
                      <el-form-item label="供应商编码" prop="code">
                        <el-input v-model="form.code" :disabled="isDisabled" placeholder="供应商编码（不填自动生成）" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="供应商名称" prop="name">
                        <el-input v-model="form.name" placeholder="请输入供应商名称" @input="supplierNameChange" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="名称简码" prop="referredCode">
                        <el-input v-model="form.referredCode" placeholder="可随名称自动生成" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="公司简称" prop="companyReferred">
                        <el-input v-model="form.companyReferred" placeholder="公司简称" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="12">
                      <el-form-item label="HIS供应商ID" prop="hisId">
                        <el-input
                          v-model="form.hisId"
                          :disabled="!!form.id || !supplierImportRequiresHisId"
                          :placeholder="hisIdPlaceholder"
                        />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="法人" prop="legalPerson">
                        <el-input v-model="form.legalPerson" placeholder="法人" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="状态" prop="supplierStatus">
                        <el-select v-model="form.supplierStatus" placeholder="状态" clearable style="width: 100%">
                          <el-option
                            v-for="d in dict.type.is_use_status"
                            :key="d.value"
                            :label="d.label"
                            :value="d.value"
                          />
                        </el-select>
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="6">
                      <el-form-item label="税号" prop="taxNumber">
                        <el-input v-model="form.taxNumber" placeholder="请输入税号" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="资质有效期" prop="validTime">
                        <el-date-picker
                          v-model="form.validTime"
                          type="date"
                          placeholder="选择日期"
                          value-format="yyyy-MM-dd"
                          style="width: 100%"
                          clearable
                        />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="证件号" prop="certNumber">
                        <el-input v-model="form.certNumber" placeholder="证件号" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="注册资金" prop="regMoney">
                        <el-input v-model="form.regMoney" placeholder="注册资金" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="6">
                      <el-form-item label="地址" prop="address">
                        <el-input v-model="form.address" placeholder="地址" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="银行账号" prop="bankAccount">
                        <el-input v-model="form.bankAccount" placeholder="银行账号" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="联系人" prop="contacts">
                        <el-input v-model="form.contacts" placeholder="联系人" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="联系电话" prop="contactsPhone">
                        <el-input v-model="form.contactsPhone" placeholder="联系电话" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="6">
                      <el-form-item label="网址" prop="website">
                        <el-input v-model="form.website" placeholder="网址" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="邮编" prop="zipCode">
                        <el-input v-model="form.zipCode" placeholder="邮编" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="邮箱" prop="email">
                        <el-input v-model="form.email" placeholder="邮箱" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="传真" prop="fax">
                        <el-input v-model="form.fax" placeholder="传真" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="6">
                      <el-form-item label="公司负责人" prop="companyPerson">
                        <el-input v-model="form.companyPerson" placeholder="公司负责人" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="6">
                      <el-form-item label="电话" prop="phone">
                        <el-input v-model="form.phone" placeholder="电话" />
                      </el-form-item>
                    </el-col>
                    <el-col :span="12">
                      <el-form-item label="经营范围" prop="supplierRange">
                        <el-input v-model="form.supplierRange" type="textarea" :rows="2" placeholder="请输入经营范围" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="24">
                      <el-form-item label="备注" prop="remark">
                        <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="备注" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row :gutter="16">
                    <el-col :span="24">
                      <el-form-item label="供应商类型" prop="supplierType">
                        <div class="supplier-type-buttons">
                          <span
                            v-for="type in supplierTypeOptions"
                            :key="type.value"
                            :class="['supplier-type-btn', { 'active': form.supplierTypeList && form.supplierTypeList.includes(type.value) }]"
                            @click="toggleSupplierType(type.value)"
                          >{{ type.label }}</span>
                        </div>
                      </el-form-item>
                    </el-col>
                  </el-row>
            </el-form>
          </div>
        </el-tab-pane>

        <el-tab-pane name="contract">
          <span slot="label"><span class="supplier-tab-label">合同信息</span></span>
          <div class="supplier-tab-pane-body">
                <div v-if="!form || !form.id" class="supplier-contract-empty">
                  请先保存供应商后再查看合同信息
                </div>
                <template v-else>
                  <el-table
                    v-loading="contractLoading"
                    :data="contractList"
                    border
                    size="small"
                    class="supplier-contract-table"
                    max-height="420"
                  >
                    <el-table-column label="序号" type="index" width="55" align="center" />
                    <el-table-column label="单号" prop="billNo" min-width="150" show-overflow-tooltip />
                    <el-table-column label="合同类型" prop="contractType" width="90" align="center">
                      <template slot-scope="scope">{{ contractTypeLabel(scope.row.contractType) }}</template>
                    </el-table-column>
                    <el-table-column label="合同编号" prop="contractNo" min-width="120" show-overflow-tooltip />
                    <el-table-column label="合同名称" prop="contractName" min-width="140" show-overflow-tooltip />
                    <el-table-column label="合同金额" prop="contractAmt" width="110" align="center">
                      <template slot-scope="scope">{{ formatContractAmt(scope.row.contractAmt) }}</template>
                    </el-table-column>
                    <el-table-column label="申请日期" prop="billDate" width="110" align="center" />
                    <el-table-column label="开始日期" prop="contractStartDate" width="110" align="center" />
                    <el-table-column label="结束日期" prop="contractEndDate" width="110" align="center" />
                    <el-table-column label="状态" prop="billStatus" width="90" align="center">
                      <template slot-scope="scope">
                        <el-tag :type="billStatusTagType(scope.row.billStatus)" size="small">
                          {{ billStatusLabel(scope.row.billStatus) }}
                        </el-tag>
                      </template>
                    </el-table-column>
                  </el-table>
                  <div v-if="!contractLoading && (!contractList || !contractList.length)" class="supplier-contract-empty">
                    暂无合同数据
                  </div>
                </template>
          </div>
        </el-tab-pane>
      </el-tabs>

      <div class="modal-footer-fixed supplier-modal-footer">
        <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="submitForm">保 存</el-button>
        <el-button size="small" class="spd-btn spd-btn--secondary" @click="cancel">取 消</el-button>
      </div>
    </div>
  </div>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import { listContract } from '@/api/caigou/contract'

export default {
  name: 'SupplierEditDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'Supplier')],
  dicts: ['is_use_status'],
  inheritAttrs: false,
  data() {
    return {
      activeTab: 'form',
      contractList: [],
      contractLoading: false
    }
  },
  watch: {
    open(val) {
      if (val) {
        this.activeTab = 'form'
        this.contractList = []
      }
    }
  },
  methods: {
    onTabClick(tab) {
      const name = (tab && (tab.name || tab.paneName)) || this.activeTab
      if (name === 'contract') {
        this.loadSupplierContracts()
      }
    },
    loadSupplierContracts() {
      const supplierId = this.form && this.form.id
      if (!supplierId) {
        this.contractList = []
        return
      }
      this.contractLoading = true
      listContract({
        pageNum: 1,
        pageSize: 200,
        supplierId
      }).then(res => {
        const rows = (res && res.rows) || (res && res.data && res.data.rows) || []
        this.contractList = Array.isArray(rows) ? rows : []
      }).catch(() => {
        this.contractList = []
      }).finally(() => {
        this.contractLoading = false
      })
    },
    contractTypeLabel(type) {
      if (type === 'new') return '新签'
      if (type === 'renew') return '续签'
      return type || '--'
    },
    billStatusLabel(status) {
      const s = String(status == null ? '' : status)
      if (s === '2') return '已审核'
      if (s === '1') return '未审核'
      if (s === '0') return '未提交'
      return '--'
    },
    billStatusTagType(status) {
      const s = String(status == null ? '' : status)
      if (s === '2') return 'success'
      if (s === '1') return 'warning'
      return 'info'
    },
    formatContractAmt(v) {
      if (v == null || v === '') return '--'
      const n = Number(v)
      return Number.isNaN(n) ? String(v) : n.toFixed(2)
    }
  }
}
</script>

<style scoped>
.supplier-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: var(--spd-side-theme, #2563EB);
  min-height: 40px;
  flex-shrink: 0;
}

.supplier-modal-header .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--spd-side-theme-on, #fff);
  line-height: 1.4;
}

.supplier-modal-header .close-btn,
.supplier-modal-header .close-btn >>> span {
  border: none !important;
  background: transparent !important;
  color: #fff !important;
  opacity: 0.95;
}

.supplier-modal-header .close-btn:hover,
.supplier-modal-header .close-btn:focus,
.supplier-modal-header .close-btn:hover >>> span,
.supplier-modal-header .close-btn:focus >>> span {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
  opacity: 1;
}

.supplier-detail-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
}

.supplier-detail-tabs >>> .el-tabs__header {
  flex-shrink: 0;
  margin: 0;
  background: #fff;
  z-index: 10;
  padding: 0 16px;
  border-bottom: 1px solid #E5E6EB;
}

.supplier-detail-tabs >>> .el-tabs__nav-wrap::after {
  display: none;
}

.supplier-detail-tabs >>> .el-tabs__active-bar {
  display: none;
}

.supplier-detail-tabs >>> .el-tabs__item {
  height: 36px;
  line-height: 36px;
  padding: 0 20px;
  color: #909399;
  background: #fff;
  border-bottom: 2px solid transparent;
}

.supplier-detail-tabs >>> .el-tabs__item:hover {
  color: #606266;
  background: #F5F7FA;
}

.supplier-detail-tabs >>> .el-tabs__item.is-active {
  color: #2563EB;
  background: #EFF6FF;
  border-bottom-color: #2563EB;
}

.supplier-detail-tabs >>> .el-tabs__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0;
  background: #fff;
}

.supplier-tab-pane-body {
  padding: 12px 16px 8px;
  background: #fff;
}

/* 输入框高度对齐列表搜索条件（32px） */
.supplier-form-grid >>> .el-form-item {
  margin-bottom: 12px;
}

.supplier-form-grid >>> .el-form-item__label {
  line-height: 32px;
  padding-bottom: 0;
}

.supplier-form-grid >>> .el-form-item__content {
  line-height: 32px;
}

.supplier-form-grid >>> .el-input__inner,
.supplier-form-grid >>> .el-range-editor.el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
  font-size: 13px;
}

.supplier-form-grid >>> .el-input__icon {
  line-height: 32px !important;
}

/* 输入框宽度缩短约 1/3（约为原宽度的 2/3） */
.supplier-form-grid >>> .el-input,
.supplier-form-grid >>> .el-select,
.supplier-form-grid >>> .el-date-editor.el-input,
.supplier-form-grid >>> .el-date-editor.el-input__inner {
  width: 66% !important;
  max-width: 200px !important;
}

.supplier-form-grid >>> .el-col-12 .el-input,
.supplier-form-grid >>> .el-col-12 .el-select,
.supplier-form-grid >>> .el-col-12 .el-date-editor.el-input {
  width: 66% !important;
  max-width: 360px !important;
}

.supplier-form-grid >>> .el-col-24 .el-textarea,
.supplier-form-grid >>> .el-col-24 .el-input {
  width: 80% !important;
  max-width: 640px !important;
}

.supplier-form-grid >>> .el-textarea__inner {
  font-size: 13px;
  line-height: 1.5;
}

.supplier-type-buttons {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.supplier-type-btn {
  display: inline-flex;
  padding: 0 16px;
  border: 1px solid #DCDFE6;
  border-radius: 4px;
  background: #fff;
  color: #606266;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 13px;
  user-select: none;
  height: 32px;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
}

.supplier-type-btn:hover {
  border-color: #409EFF;
  color: #409EFF;
}

.supplier-type-btn.active {
  background: #409EFF;
  border-color: #409EFF;
  color: #fff;
}

.supplier-contract-empty {
  text-align: center;
  color: #909399;
  font-size: 13px;
  padding: 36px 12px;
}

.supplier-contract-table {
  width: 100%;
}

.supplier-modal-footer {
  flex-shrink: 0;
}
</style>
